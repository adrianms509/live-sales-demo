import { authService } from './authService.js';
import { config } from '../config/index.js';
import { createTimeoutController, parseJsonSafely } from '../utils/helpers.js';

class FabricService {
  async executeQuery(query, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    if (!endpoint || !database || !query) {
      throw new Error('Missing required fields: endpoint, database, query');
    }

    console.log('📊 Executing Fabric query:', query.substring(0, 100) + '...');
    
    const { controller, cleanup } = createTimeoutController(config.timeouts.fabricQuery);
    
    try {
      const bearer = await authService.getBearerToken();
      
      const response = await fetch(`${endpoint}/v1/rest/query`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${bearer}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          db: database,
          csl: query
        }),
        signal: controller.signal
      });

      const raw = await response.text();
      const data = parseJsonSafely(raw);

      if (!response.ok) {
        console.error('❌ Fabric Query Error:', response.status, response.statusText, raw?.slice(0, 500));
        throw new Error(`Fabric query failed: ${response.status} ${response.statusText}`);
      }

      console.log('✅ Fabric query successful', response.status);
      return typeof data === 'string' ? { message: data } : data;
      
    } finally {
      cleanup();
    }
  }

  async ingestRows(table, rows, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    // Validate inputs
    if (!table || !Array.isArray(rows) || rows.length === 0) {
      throw new Error('Missing fields: table name and rows array');
    }

    if (!config.fabric.allowedTables.includes(table)) {
      throw new Error(`Ingest to table '${table}' is not allowed. Allowed tables: ${config.fabric.allowedTables.join(', ')}`);
    }

    if (!endpoint || !database) {
      throw new Error('Missing Fabric endpoint or database configuration');
    }

    console.log('📥 Ingest request:', { 
      table, 
      rows: rows.length, 
      database, 
      endpoint: endpoint.replace(/:\/\/.+?\//, '://***redacted***/') 
    });

    const csl = this.buildIngestCommand(table, rows);
    const { controller, cleanup } = createTimeoutController(config.timeouts.fabricIngest);

    try {
      const bearer = await authService.getBearerToken();

      const response = await fetch(`${endpoint}/v1/rest/mgmt`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${bearer}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          db: database,
          csl
        }),
        signal: controller.signal
      });

      const raw = await response.text();
      const data = parseJsonSafely(raw);

      if (!response.ok) {
        console.error('❌ Fabric ingest error:', response.status, response.statusText, raw?.slice(0, 500));
        throw new Error(`Fabric ingest failed: ${response.status} ${response.statusText}`);
      }

      console.log('✅ Fabric ingest successful', response.status);
      return { ok: true, result: data };
      
    } finally {
      cleanup();
    }
  }

  buildIngestCommand(table, rows) {
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'number' || typeof val === 'bigint') return String(val);
      if (val instanceof Date) return val.toISOString();
      const s = String(val);
      const escaped = s.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    let columns;
    if (table === 'InventoryAdjustments' && rows[0] && 'AdjustmentId' in rows[0]) {
      // Use predefined column order for InventoryAdjustments
      columns = ['AdjustmentId', 'Timestamp', 'StoreId', 'ProductCode', 'ProductName', 'DeltaQuantity'];
    } else {
      columns = Object.keys(rows[0]);
    }

    const csvLines = rows.map(r => columns.map(c => escapeCsv(r[c])).join(','));
    const inline = csvLines.join('\n');
    
    return `.ingest inline into table ${table} <|\n${inline}`;
  }

  async clearTable(table, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    if (!table || !endpoint || !database) {
      throw new Error('Missing fields: table, endpoint, database');
    }

    if (!config.fabric.allowedTables.includes(table)) {
      throw new Error(`Clear not allowed for table '${table}'`);
    }

    console.log('🧹 Clearing table:', table);

    // First, check if table exists and create it if needed
    if (table === 'InventoryAdjustments') {
      console.log('🔍 Ensuring InventoryAdjustments table exists...');
      await this.ensureInventoryTableExists(endpoint, database);
    }

    const clearCommands = [
      // Fabric Event House specific commands
      `.drop table ${table} ifexists`,
      `.create-or-alter table ${table} (AdjustmentId: string, Timestamp: datetime, StoreId: string, ProductCode: string, ProductName: string, DeltaQuantity: int)`,
      // Standard Kusto commands (fallback)
      `.clear table ${table} data`,
      `.delete ${table}`,
      `${table} | delete`,
      `.drop table ${table}; .create table ${table} (AdjustmentId: string, Timestamp: datetime, StoreId: string, ProductCode: string, ProductName: string, DeltaQuantity: int)`
    ];

    const bearer = await authService.getBearerToken();

    for (const csl of clearCommands) {
      console.log('🔄 Trying clear command:', csl);
      
      const { controller, cleanup } = createTimeoutController(config.timeouts.fabricQuery);
      
      try {
        const response = await fetch(`${endpoint}/v1/rest/mgmt`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${bearer}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ db: database, csl }),
          signal: controller.signal
        });
        
        const raw = await response.text();
        const data = parseJsonSafely(raw);
        
        if (response.ok) {
          console.log('✅ Clear successful with command:', csl);
          return { ok: true, method: 'clear_command', command: csl };
        } else {
          const errorData = parseJsonSafely(raw);
          console.warn('⚠️ Clear failed with command:', csl, response.status);
          console.warn('📋 Error details:', JSON.stringify(errorData, null, 2));
        }
      } catch (error) {
        console.warn('⚠️ Clear error with command:', csl, error.message);
      } finally {
        cleanup();
      }
    }

    // If all standard methods fail, try to handle continuous export
    return await this.handleContinuousExportAndRetry(table, endpoint, database, bearer, clearCommands[0]);
  }

  async handleContinuousExportAndRetry(table, endpoint, database, bearer, clearCommand) {
    console.log('🔍 Attempting to resolve continuous export blocking...');
    
    const { controller, cleanup } = createTimeoutController(config.timeouts.fabricQuery);
    
    try {
      // Try to disable continuous export
      const disableExportCsl = `.disable continuous-export ${config.fabric.continuousExportId}`;
      console.log('🔄 Attempting to disable continuous export:', config.fabric.continuousExportId);
      
      const disableResponse = await fetch(`${endpoint}/v1/rest/mgmt`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${bearer}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ db: database, csl: disableExportCsl }),
        signal: controller.signal
      });
      
      if (disableResponse.ok) {
        console.log('✅ Continuous export disabled, retrying clear...');
        
        // Retry the clear command
        const retryResponse = await fetch(`${endpoint}/v1/rest/mgmt`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${bearer}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ db: database, csl: clearCommand }),
          signal: controller.signal
        });
        
        if (retryResponse.ok) {
          console.log('✅ Clear successful after disabling export');
          return { ok: true, method: 'clear_after_disable_export' };
        }
      }
      
      throw new Error('All clear methods failed - continuous export may be blocking deletion');
      
    } finally {
      cleanup();
    }
  }

  async ensureInventoryTableExists(endpoint, database) {
    const bearer = await authService.getBearerToken();
    
    try {
      // Try to create the table (idempotent operation)
      const createTableCommand = `.create-or-alter table InventoryAdjustments (
        AdjustmentId: string,
        Timestamp: datetime,
        StoreId: string,
        ProductCode: string,
        ProductName: string,
        DeltaQuantity: int
      )`;
      
      console.log('🏗️ Creating/ensuring InventoryAdjustments table...');
      
      const { controller, cleanup } = createTimeoutController(config.timeouts.fabricQuery);
      
      try {
        const response = await fetch(`${endpoint}/v1/rest/mgmt`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${bearer}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ db: database, csl: createTableCommand }),
          signal: controller.signal
        });
        
        const raw = await response.text();
        
        if (response.ok) {
          console.log('✅ InventoryAdjustments table ensured');
        } else {
          console.warn('⚠️ Table creation failed (might already exist):', response.status, raw?.slice(0, 200));
        }
      } finally {
        cleanup();
      }
    } catch (error) {
      console.warn('⚠️ Error ensuring table exists (continuing anyway):', error.message);
    }
  }
}

export const fabricService = new FabricService();

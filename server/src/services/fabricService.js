import { authService } from './authService.js';
import { config } from '../config/index.js';
import { createTimeoutController, parseJsonSafely } from '../utils/helpers.js';
import { lookup } from 'dns/promises';

/**
 * Clean, consolidated Fabric Service
 * Handles all Fabric Event House operations with consistent patterns
 */
class FabricService {
  constructor() {
    // Centralized table schema definitions
    this.TABLE_SCHEMAS = {
      'PurchaseOrders': {
        createCommand: `.create table PurchaseOrders (
          OrderId: string,
          ProductName: string,
          ProductCode: string,
          Quantity: int,
          UnitCost: real,
          TotalCost: real,
          SupplierId: string,
          SupplierName: string,
          OrderDate: datetime,
          ExpectedDeliveryDate: datetime,
          ActualDeliveryDate: datetime,
          Status: string,
          Priority: string,
          ReasonCode: string,
          CreatedBy: string,
          Notes: string
        )`,
        columns: ['OrderId', 'ProductName', 'ProductCode', 'Quantity', 'UnitCost', 'TotalCost', 
                 'SupplierId', 'SupplierName', 'OrderDate', 'ExpectedDeliveryDate', 'ActualDeliveryDate', 
                 'Status', 'Priority', 'ReasonCode', 'CreatedBy', 'Notes']
      },
      'InventoryAdjustments': {
        createCommand: `.create table InventoryAdjustments (
          AdjustmentId: string,
          Timestamp: datetime,
          StoreId: string,
          ProductCode: string,
          ProductName: string,
          DeltaQuantity: int
        )`,
        columns: ['AdjustmentId', 'Timestamp', 'StoreId', 'ProductCode', 'ProductName', 'DeltaQuantity']
      }
      ,
      'Inventory': {
        createCommand: `.create table Inventory (
          ProductId: string,
          ProductName: string,
          ProductCode: string,
          Category: string,
          CurrentStock: int,
          MinStock: int,
          MaxStock: int,
          UnitCost: real,
          SupplierId: string,
          SupplierName: string,
          LeadTimeDays: int,
          LastUpdated: datetime,
          CreatedDate: datetime,
          IsActive: bool
        )`,
        columns: ['ProductId','ProductName','ProductCode','Category','CurrentStock','MinStock','MaxStock','UnitCost','SupplierId','SupplierName','LeadTimeDays','LastUpdated','CreatedDate','IsActive']
      },
      'ProductMaster': {
        createCommand: `.create table ProductMaster (
          ProductId: string,
          ProductName: string,
          ProductCode: string,
          Category: string,
          Description: string,
          UnitCost: real,
          SupplierId: string,
          SupplierName: string,
          CreatedDate: datetime,
          LastUpdated: datetime,
          IsActive: bool
        )`,
        columns: ['ProductId','ProductName','ProductCode','Category','Description','UnitCost','SupplierId','SupplierName','CreatedDate','LastUpdated','IsActive']
      },
      'InventoryEvents': {
        createCommand: `.create table InventoryEvents (
          EventId: string,
          Timestamp: datetime,
          ProductId: string,
          ProductCode: string,
          DeltaQuantity: int,
          StoreId: string,
          Reason: string,
          Source: string
        )`,
        columns: ['EventId','Timestamp','ProductId','ProductCode','DeltaQuantity','StoreId','Reason','Source']
      }
      ,
      'SalesStream': {
        createCommand: `.create table SalesStream (
          TransactionId: string,
          TimeGenerated: datetime,
          ProductId: string,
          ProductCode: string,
          ProductName: string,
          Category: string,
          Quantity: int,
          UnitPrice: real,
          Store: string,
          StoreId: string,
          TotalAmount: real,
          CustomerId: string,
          PaymentMethod: string
        )`,
        columns: ['TransactionId','TimeGenerated','ProductId','ProductCode','ProductName','Category','Quantity','UnitPrice','Store','StoreId','TotalAmount','CustomerId','PaymentMethod']
      }
    };
  }

  /**
   * Execute a management command against Fabric
   */
  async executeManagementCommand(command, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    return this._executeCommand(command, endpoint, database, '/v1/rest/mgmt');
  }

  /**
   * Execute a query against Fabric
   */
  async executeQuery(query, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    const result = await this._executeCommand(query, endpoint, database, '/v1/rest/query');
    console.log('✅ Fabric query successful');
    return typeof result === 'string' ? { message: result } : result;
  }

  /**
   * Ingest rows into a Fabric table
   */
  async ingestRows(table, rows, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    this._validateIngestParams(table, rows, endpoint, database);
    
    console.log('📥 Ingest request:', { 
      table, 
      rows: rows.length, 
      database, 
      endpoint: this._redactEndpoint(endpoint)
    });

    const csl = this._buildIngestCommand(table, rows);
    const result = await this.executeManagementCommand(csl, endpoint, database);
    
    console.log('✅ Fabric ingest successful');
    return { ok: true, result };
  }

  /**
   * Create a table with proper schema
   */
  async createTable(table, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    console.log('🏗️ Creating table:', table);
    
    const schema = this.TABLE_SCHEMAS[table];
    if (!schema) {
      throw new Error(`Unknown table schema for ${table}. Supported tables: ${Object.keys(this.TABLE_SCHEMAS).join(', ')}`);
    }
    
    await this.executeManagementCommand(schema.createCommand, endpoint, database);
    console.log('✅ Table created successfully');
    
    return { 
      ok: true, 
      method: 'create_table', 
      details: 'Table created successfully'
    };
  }

  /**
   * Drop a table completely
   */
  async dropTable(table, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    console.log('💥 Dropping table:', table);
    
    // Check if table exists first
    try {
      await this.executeManagementCommand(`.show table ${table}`, endpoint, database);
    } catch (error) {
      console.log(`📋 Table ${table} does not exist, nothing to drop`);
      return { 
        ok: true, 
        method: 'table_not_exists', 
        details: 'Table did not exist'
      };
    }
    
    await this.executeManagementCommand(`.drop table ${table} ifexists`, endpoint, database);
    console.log('✅ Table dropped successfully');
    
    return { 
      ok: true, 
      method: 'drop_table', 
      details: 'Table dropped successfully'
    };
  }

  /**
   * Nuclear clear: Drop and recreate table (bypasses all continuous export issues)
   */
  async forceTableClear(table, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    console.log('🚀 Starting nuclear table clear (drop + recreate) for:', table);
    
    try {
      // Step 1: Drop the table
      console.log('💥 Step 1: Dropping table...');
      const dropResult = await this.dropTable(table, endpoint, database);
      
      if (!dropResult.ok) {
        throw new Error(`Failed to drop table: ${dropResult.details}`);
      }
      
      // Step 2: Recreate the table
      console.log('🏗️ Step 2: Recreating table...');
      const createResult = await this.createTable(table, endpoint, database);
      
      if (!createResult.ok) {
        throw new Error(`Failed to recreate table: ${createResult.details}`);
      }
      
      // Step 3: Verify table is empty
      const countResult = await this.executeQuery(`${table} | count`, endpoint, database);
      const rowCount = countResult?.Tables?.[0]?.Rows?.[0]?.[0] || 0;
      
      console.log(`✅ Nuclear clear completed - table ${table} now has ${rowCount} rows`);
      
      return { 
        ok: true, 
        method: 'nuclear_clear', 
        rowsRemaining: rowCount,
        details: 'Table dropped and recreated successfully'
      };
      
    } catch (error) {
      console.error('❌ Nuclear clear error:', error.message);
      throw error;
    }
  }

  /**
   * Standard table clear (tries simple methods first, falls back to nuclear)
   */
  async clearTable(table, endpoint = config.fabric.endpoint, database = config.fabric.database) {
    this._validateTableName(table);
    
    console.log('🧹 Starting table clear for:', table);
    
    // Check if table is already empty
    try {
      const countResult = await this.executeQuery(`${table} | count`, endpoint, database);
      const currentCount = countResult?.Tables?.[0]?.Rows?.[0]?.[0] || 0;
      console.log(`📊 Table ${table} currently has ${currentCount} records`);
      
      if (currentCount === 0) {
        console.log('✅ Table is already empty');
        return { ok: true, method: 'already_empty', rowsRemaining: 0 };
      }
    } catch (error) {
      console.warn('⚠️ Could not check table count, proceeding with clear:', error.message);
    }

    // Try simple clear commands first
    const clearCommands = [
      `.clear table ${table} data`,
      `.clear table ${table}`
    ];

    for (const command of clearCommands) {
      try {
        console.log('🔄 Trying clear command:', command);
        await this.executeManagementCommand(command, endpoint, database);
        
        // Verify it worked
        const verifyResult = await this.executeQuery(`${table} | count`, endpoint, database);
        const rowCount = verifyResult?.Tables?.[0]?.Rows?.[0]?.[0] || 0;
        
        if (rowCount === 0) {
          console.log('✅ Table cleared successfully with command:', command);
          return { ok: true, method: 'clear_data', command, rowsRemaining: 0 };
        }
      } catch (error) {
        console.warn('⚠️ Clear command failed:', command, error.message);
      }
    }

    // If simple methods fail, use nuclear option
    console.log('🚀 Simple clear methods failed, using nuclear option...');
    return await this.forceTableClear(table, endpoint, database);
  }

  // ==================== PRIVATE HELPER METHODS ====================

  /**
   * Execute a command against Fabric (query or management)
   */
  async _executeCommand(command, endpoint, database, apiPath) {
    if (!endpoint || !database || !command) {
      throw new Error('Missing required fields: endpoint, database, command');
    }

    console.log('📊 Executing Fabric command:', command.substring(0, 100) + '...');
    
    const { controller, cleanup } = createTimeoutController(config.timeouts.fabricQuery);
    
    try {
      const bearer = await authService.getBearerToken();
      
      const response = await fetch(`${endpoint}${apiPath}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${bearer}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          db: database,
          csl: command
        }),
        signal: controller.signal
      });

      const raw = await response.text();
      const data = parseJsonSafely(raw);

      if (!response.ok) {
        console.error('❌ Fabric Command Error:', response.status, response.statusText, raw?.slice(0, 500));
        throw new Error(`Fabric command failed: ${response.status} ${response.statusText} - ${raw?.slice(0, 200)}`);
      }

      return data;
      
    } finally {
      cleanup();
    }
  }

  /**
   * Build ingest command for CSV data
   */
  _buildIngestCommand(table, rows) {
    const schema = this.TABLE_SCHEMAS[table];
    const columns = schema ? schema.columns : Object.keys(rows[0]);
    
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'number' || typeof val === 'bigint') return String(val);
      if (val instanceof Date) return val.toISOString();
      const s = String(val);
      const escaped = s.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const csvLines = rows.map(r => columns.map(c => escapeCsv(r[c])).join(','));
    const inline = csvLines.join('\n');
    
    return `.ingest inline into table ${table} <|\n${inline}`;
  }

  /**
   * Validate ingest parameters
   */
  _validateIngestParams(table, rows, endpoint, database) {
    if (!table || !Array.isArray(rows) || rows.length === 0) {
      throw new Error('Missing fields: table name and rows array');
    }

    if (!config.fabric.allowedTables.includes(table)) {
      throw new Error(`Ingest to table '${table}' is not allowed. Allowed tables: ${config.fabric.allowedTables.join(', ')}`);
    }

    if (!endpoint || !database) {
      throw new Error('Missing Fabric endpoint or database configuration');
    }
  }

  /**
   * Validate table name against allowed tables
   */
  _validateTableName(table) {
    const normalizedTable = config.fabric.allowedTables.find(
      allowed => allowed.toLowerCase() === table.toLowerCase().trim()
    );

    if (!normalizedTable) {
      throw new Error(`Operation not allowed for table '${table}'. Allowed tables: ${config.fabric.allowedTables.join(', ')}`);
    }

    return normalizedTable;
  }

  /**
   * Redact sensitive parts of endpoint for logging
   */
  _redactEndpoint(endpoint) {
    return endpoint.replace(/:\/\/.+?\//, '://***redacted***/');
  }
}

export const fabricService = new FabricService();

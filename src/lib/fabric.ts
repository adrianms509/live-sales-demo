import { Sale } from './types';
import { getConfiguration, getProxyEndpoint } from './config';
import { STORE_CODES } from '../constants';

export interface FabricConfig {
  endpoint: string;
  database: string;
  isEnabled: boolean;
}

export interface KQLQuery {
  csl: string;
  db: string;
}

// Sample KQL queries for Hornbach sales data
export const SAMPLE_KQL_QUERIES = {
  // Real-time sales stream
  liveStream: `
    SalesStream
    | extend Store = case(
        StoreId == "HB-HAM", "Hamburg",
        StoreId == "HB-MUC", "München", 
        StoreId == "HB-BER", "Berlin",
        StoreId == "HB-KOL", "Köln",
        StoreId == "HB-STU", "Stuttgart",
        StoreId == "HB-DUS", "Düsseldorf",
        StoreId
    )
    | project 
        Id = TransactionId,
        Timestamp = TimeGenerated,
        Product = ProductName,
        Category = Category,
        Quantity = Quantity,
        Price = UnitPrice,
        Store = Store,
        Total = TotalAmount
    | order by Timestamp desc
  `,
  
  // Recent sales for specific timeframe
  recentSales: (minutes: number = 15) => `
    SalesStream
    | extend Store = case(
        StoreId == "HB-HAM", "Hamburg",
        StoreId == "HB-MUC", "München", 
        StoreId == "HB-BER", "Berlin",
        StoreId == "HB-KOL", "Köln",
        StoreId == "HB-STU", "Stuttgart",
        StoreId == "HB-DUS", "Düsseldorf",
        StoreId
    )
    | project 
        Id = TransactionId,
        Timestamp = TimeGenerated,
        Product = ProductName,
        Category = Category,
        Quantity = Quantity,
        Price = UnitPrice,
        Store = Store,
        Total = TotalAmount
    | order by Timestamp desc
    | limit 50
  `
};

/**
 * Clean, simplified Fabric Service for frontend
 */
export class FabricService {
  private config: FabricConfig;
  
  // Inventory adjustment batching
  private inventoryAdjustQueue: Array<{
    AdjustmentId: string;
    Timestamp: string;
    ProductCode: string;
    ProductName: string;
    StoreId: string;
    DeltaQuantity: number;
  }> = [];
  
  private inventoryFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private processedAdjustments = new Set<string>();
  
  private readonly INVENTORY_FLUSH_INTERVAL_MS = 1000; // 1s
  private readonly INVENTORY_FLUSH_BATCH_SIZE = 20;    // up to 20 rows per call

  constructor(config: FabricConfig) {
    this.config = {
      endpoint: config.endpoint || DEFAULT_FABRIC_CONFIG.endpoint,
      database: config.database || DEFAULT_FABRIC_CONFIG.database,
      isEnabled: config.isEnabled !== undefined ? config.isEnabled : DEFAULT_FABRIC_CONFIG.isEnabled
    };
  }

  // ==================== PUBLIC API METHODS ====================

  /**
   * Execute KQL query against Fabric Event House
   */
  async executeKQLQuery(query: string): Promise<any[]> {
    if (!this.config.endpoint) {
      throw new Error('Fabric configuration is incomplete. Please check your environment variables.');
    }

    try {
      const proxyEndpoint = getProxyEndpoint();
      const requestBody = {
        query,
        endpoint: this.config.endpoint,
        database: this.config.database
      };

      // Log the exact request to help debug which query is failing
      console.log('🔁 Fabric request (frontend)', {
        proxyEndpoint: proxyEndpoint + '/api/fabric/query',
        endpoint: this.config.endpoint,
        database: this.config.database,
        queryPreview: typeof query === 'string' ? query.substring(0, 2000) : String(query),
        fullPayload: requestBody
      });

      let response;
      try {
        response = await fetch(`${proxyEndpoint}/api/fabric/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
      } catch (fetchErr) {
        // Surface the failing request details when fetch itself fails
        console.error('❌ Frontend fetch to /api/fabric/query failed', {
          error: fetchErr?.message || String(fetchErr),
          name: fetchErr?.name,
          code: (fetchErr as any)?.code,
          proxyEndpoint: proxyEndpoint + '/api/fabric/query',
          requestBody
        });
        throw fetchErr;
      }

      if (!response.ok) {
        // Try to read body as json/text for more context
        let errorText = '';
        try {
          errorText = await response.text();
        } catch (e) {
          errorText = `(failed to read response body: ${(e as Error).message})`;
        }

        console.error('❌ Fabric API returned error (frontend)', {
          status: response.status,
          statusText: response.statusText,
          proxyEndpoint: proxyEndpoint + '/api/fabric/query',
          requestBody,
          responsePreview: errorText?.slice(0, 2000)
        });

        let parsed;
        try { parsed = JSON.parse(errorText); } catch { parsed = errorText; }
        throw new Error(`Fabric API Error: ${response.status} - ${JSON.stringify(parsed)}`);
      }

      const data = await response.json();
      return this.parseFabricResponse(data);
    } catch (error: any) {
      console.error('Fabric query failed:', error);
      const message = error?.message || 'Unknown error';
      throw new Error(`Fabric query failed: ${message}`);
    }
  }

  /**
   * Record an inventory adjustment (batched for efficiency)
   */
  async recordInventoryAdjustment(params: {
    productCode?: string;
    productName: string;
    store: string; // can be store name (e.g., "Köln") or code (e.g., "HB-KOL")
    deltaQuantity: number; // negative to decrement
    timestamp: string; // ISO string
    adjustmentId?: string; // optional idempotency key (e.g., sale id)
  }): Promise<void> {
    const { productCode, productName, store, deltaQuantity, timestamp, adjustmentId } = params;

    // Create deduplication key
    const dedupeKey = adjustmentId || `${productName}-${store}-${timestamp}-${deltaQuantity}`;
    
    // Check if already processed
    if (this.processedAdjustments.has(dedupeKey)) {
      console.log('🔄 Skipping duplicate inventory adjustment:', dedupeKey);
      return;
    }
    
    // Mark as processed and clean up old entries
    this.processedAdjustments.add(dedupeKey);
    this._cleanupProcessedAdjustments();

    console.log('📝 Recording inventory adjustment:', { 
      adjustmentId: dedupeKey, 
      productName, 
      store, 
      deltaQuantity,
      queueLength: this.inventoryAdjustQueue.length 
    });

    // Map store name to code if needed
    const storeId = this._mapStoreNameToCode(store);

    // Add to batch queue
    this.inventoryAdjustQueue.push({
      AdjustmentId: dedupeKey,
      Timestamp: timestamp,
      StoreId: storeId,
      ProductCode: productCode || '',
      ProductName: productName,
      DeltaQuantity: Number(deltaQuantity)
    });

    // Schedule or trigger flush
    this._scheduleFlush();
  }

  /**
   * Force-flush pending inventory adjustments
   */
  async flushInventoryAdjustmentsNow(): Promise<void> {
    if (this.inventoryFlushTimer) {
      clearTimeout(this.inventoryFlushTimer);
      this.inventoryFlushTimer = null;
    }
    await this._flushInventoryAdjustments(0);
  }

  /**
   * Clear all rows from InventoryAdjustments table
   */
  async clearInventoryAdjustments(useForce: boolean = true): Promise<boolean> {
    return this._clearTable('InventoryAdjustments', useForce);
  }

  /**
   * Clear all rows from PurchaseOrders table
   */
  async clearPurchaseOrders(useForce: boolean = true): Promise<boolean> {
    return this._clearTable('PurchaseOrders', useForce);
  }

  /**
   * Stream live sales data from Fabric Event House
   */
  async streamLiveSales(): Promise<Sale[]> {
    const results = await this.executeKQLQuery(SAMPLE_KQL_QUERIES.liveStream);
    return results.map(row => this.mapToSale(row));
  }

  /**
   * Get recent sales for the last N minutes
   */
  async getRecentSales(minutes: number = 15): Promise<Sale[]> {
    const query = SAMPLE_KQL_QUERIES.recentSales(minutes);
    const results = await this.executeKQLQuery(query);
    return results.map(row => this.mapToSale(row));
  }

  /**
   * Get sales since a specific timestamp
   */
  async getSalesSince(sinceTimestampIso: string, maxRows: number = 200): Promise<Sale[]> {
    const query = `
      SalesStream
      | where TimeGenerated > datetime('${sinceTimestampIso}')
      | project 
          Id = TransactionId,
          Timestamp = TimeGenerated,
          ProductCode = ProductCode,
          Product = ProductName,
          Category = Category,
          Quantity = Quantity,
          Price = UnitPrice,
          StoreId = StoreId,
          Total = TotalAmount
      | order by Timestamp asc
      | limit ${maxRows}
    `;
    const results = await this.executeKQLQuery(query);
    return results.map(row => this.mapToSale(row));
  }

  /**
   * Execute custom KQL query
   */
  async executeCustomQuery(kql: string): Promise<any[]> {
    return this.executeKQLQuery(kql);
  }

  /**
   * Get ALL sales data from SalesStream table
   */
  async getAllSalesData(): Promise<Sale[]> {
    const query = `
      SalesStream
      | extend Store = case(
          StoreId == "HB-HAM", "Hamburg",
          StoreId == "HB-MUC", "München", 
          StoreId == "HB-BER", "Berlin",
          StoreId == "HB-KOL", "Köln",
          StoreId == "HB-STU", "Stuttgart",
          StoreId == "HB-DUS", "Düsseldorf",
          StoreId
      )
      | project 
          Id = TransactionId,
          Timestamp = TimeGenerated,
          Product = ProductName,
          Category = Category,
          Quantity = Quantity,
          Price = UnitPrice,
          Store = Store,
          Total = TotalAmount
      | order by Timestamp asc
    `;
    
    const results = await this.executeKQLQuery(query);
    return results.map(row => this.mapToSale(row));
  }

  /**
   * Check if service is connected to Fabric
   */
  isConnected(): boolean {
    return !!(this.config.endpoint && this.config.isEnabled);
  }

  /**
   * Update Fabric configuration
   */
  updateConfig(config: Partial<FabricConfig>) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get debug stats for inventory adjustments
   */
  getInventoryAdjustmentStats() {
    return {
      queueLength: this.inventoryAdjustQueue.length,
      processedCount: this.processedAdjustments.size,
      hasFlushTimer: !!this.inventoryFlushTimer,
      recentProcessed: Array.from(this.processedAdjustments).slice(-10)
    };
  }

  // ==================== PRIVATE HELPER METHODS ====================

  /**
   * Ensure table exists, create if needed
   */
  private async ensureTableExists(tableName: string): Promise<void> {
    try {
      const proxyEndpoint = getProxyEndpoint();
      
      // Check if table exists by trying to query it
      const checkResponse = await fetch(`${proxyEndpoint}/api/fabric/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${tableName} | count`,
          endpoint: this.config.endpoint,
          database: this.config.database
        })
      });
      
      if (checkResponse.ok) {
        console.log(`✅ Table ${tableName} exists`);
        return;
      }
      
      // Table doesn't exist, create it
      console.log(`🏗️ Creating table ${tableName}...`);
      
      const createResponse = await fetch(`${proxyEndpoint}/api/fabric/create-table`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: tableName,
          endpoint: this.config.endpoint,
          database: this.config.database
        })
      });
      
      if (!createResponse.ok) {
        const errorText = await createResponse.text();
        console.error(`❌ Failed to create table ${tableName}:`, errorText);
        throw new Error(`Failed to create table ${tableName}: ${errorText}`);
      }
      
      console.log(`✅ Table ${tableName} created successfully`);
    } catch (error) {
      console.error(`❌ Error ensuring table ${tableName} exists:`, error);
      throw error;
    }
  }

  /**
   * Clear a table using force method by default
   */
  private async _clearTable(tableName: string, useForce: boolean): Promise<boolean> {
    try {
      console.log(`🧹 Starting clear${tableName}...`);
      
      // Flush any pending adjustments first if it's InventoryAdjustments
      if (tableName === 'InventoryAdjustments') {
        await this.flushInventoryAdjustmentsNow();
        console.log('✅ Flushed pending adjustments');
      }
      
      const proxyEndpoint = getProxyEndpoint();
      const clearEndpoint = useForce ? '/api/fabric/force-clear' : '/api/fabric/clear';
      
      const response = await fetch(`${proxyEndpoint}${clearEndpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: tableName,
          endpoint: this.config.endpoint,
          database: this.config.database
        })
      });
      
      const responseText = await response.text();
      console.log(`🧹 Clear ${tableName} response:`, response.status, responseText);
      
      if (!response.ok) {
        console.error(`❌ Clear ${tableName} failed:`, response.status, responseText);
        return false;
      }
      
      // Parse response to get details
      try {
        const result = JSON.parse(responseText);
        console.log(`✅ ${tableName} cleared successfully using method: ${result.method}, rows remaining: ${result.rowsRemaining || 0}`);
      } catch (parseError) {
        console.log(`✅ ${tableName} cleared successfully (could not parse response details)`);
      }
      
      // Clean up local state for InventoryAdjustments
      if (tableName === 'InventoryAdjustments') {
        this.inventoryAdjustQueue = [];
        this.processedAdjustments.clear();
        if (this.inventoryFlushTimer) {
          clearTimeout(this.inventoryFlushTimer);
          this.inventoryFlushTimer = null;
        }
        console.log('✅ Clear successful - cleared queue, cache, and timer');
      }
      
      return true;
    } catch (error) {
      console.error(`❌ Clear ${tableName} error:`, error);
      return false;
    }
  }

  /**
   * Flush inventory adjustments to server
   */
  private async _flushInventoryAdjustments(retryAttempt: number = 0): Promise<void> {
    if (this.inventoryAdjustQueue.length === 0) {
      this.inventoryFlushTimer = null;
      return;
    }
    
    const proxyEndpoint = getProxyEndpoint();
    const batch = this.inventoryAdjustQueue.splice(0, this.INVENTORY_FLUSH_BATCH_SIZE);
    
    console.log(`📤 Flushing ${batch.length} inventory adjustments (attempt ${retryAttempt + 1})`);
    
    const body = {
      table: 'InventoryAdjustments',
      rows: batch,
      endpoint: this.config.endpoint,
      database: this.config.database
    };

    let shouldRequeue = false;

    try {
      const response = await fetch(`${proxyEndpoint}/api/fabric/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Fabric ingest failed:', response.status, response.statusText, text?.slice(0, 500));
        
        // Retry on specific error codes and within retry limit
        if ((response.status === 429 || response.status >= 500) && retryAttempt < 3) {
          console.warn(`⚠️ Ingest failed (${response.status}). Will retry batch with backoff...`);
          shouldRequeue = true;
        } else {
          console.error(`❌ Giving up on batch after ${retryAttempt + 1} attempts. Status: ${response.status}`);
          // Remove from processed set so they can be retried later if needed
          batch.forEach(r => this.processedAdjustments.delete(r.AdjustmentId));
        }
      } else {
        console.log(`✅ Successfully ingested ${batch.length} inventory adjustment(s) on attempt ${retryAttempt + 1}`);
        shouldRequeue = false;
      }
    } catch (e) {
      console.warn('❌ Network error during inventory adjustment flush:', (e as Error).message);
      
      if (retryAttempt < 3) {
        console.warn(`⚠️ Will retry batch due to network error (attempt ${retryAttempt + 1})`);
        shouldRequeue = true;
      } else {
        console.error(`❌ Giving up on batch after ${retryAttempt + 1} network error attempts`);
        batch.forEach(r => this.processedAdjustments.delete(r.AdjustmentId));
      }
    }

    // Handle requeue with backoff
    if (shouldRequeue) {
      const backoffMs = Math.min(10000, 1000 * Math.pow(2, retryAttempt));
      console.log(`🔄 Requeuing ${batch.length} adjustments with ${backoffMs}ms backoff`);
      
      this.inventoryAdjustQueue = batch.concat(this.inventoryAdjustQueue);
      setTimeout(() => this._flushInventoryAdjustments(retryAttempt + 1), backoffMs);
      return;
    }

    // Schedule next flush if there are remaining items
    if (this.inventoryAdjustQueue.length > 0) {
      console.log(`📋 ${this.inventoryAdjustQueue.length} adjustments remaining in queue`);
      this._scheduleFlush();
    } else {
      this.inventoryFlushTimer = null;
      console.log('✅ Inventory adjustment queue is empty');
    }
  }

  /**
   * Schedule flush timer or trigger immediate flush if queue is full
   */
  private _scheduleFlush(): void {
    if (this.inventoryAdjustQueue.length >= this.INVENTORY_FLUSH_BATCH_SIZE) {
      // Fire immediately if queue is full
      if (this.inventoryFlushTimer) {
        clearTimeout(this.inventoryFlushTimer);
        this.inventoryFlushTimer = null;
      }
      this._flushInventoryAdjustments();
    } else if (!this.inventoryFlushTimer) {
      // Schedule flush if not already scheduled
      this.inventoryFlushTimer = setTimeout(() => this._flushInventoryAdjustments(), this.INVENTORY_FLUSH_INTERVAL_MS);
    }
  }

  /**
   * Clean up old processed adjustment entries to prevent memory leak
   */
  private _cleanupProcessedAdjustments(): void {
    if (this.processedAdjustments.size > 1000) {
      const entries = Array.from(this.processedAdjustments);
      this.processedAdjustments.clear();
      entries.slice(-500).forEach(key => this.processedAdjustments.add(key));
    }
  }

  /**
   * Map store name to code if needed
   */
  private _mapStoreNameToCode(store: string): string {
    const nameToCode = new Map<string, string>(
      Object.entries(STORE_CODES).map(([code, name]) => [name, code])
    );
    return nameToCode.get(store) || store; // if already a code, keep as-is
  }

  /**
   * Parse Fabric REST API response
   */
  private parseFabricResponse(data: any): any[] {
    if (data.Tables && data.Tables.length > 0) {
      const table = data.Tables[0];
      const columns = table.Columns || [];
      const rows = table.Rows || [];

      return rows.map((row: any[]) => {
        const obj: any = {};
        columns.forEach((col: any, index: number) => {
          obj[col.ColumnName] = row[index];
        });
        return obj;
      });
    }
    return [];
  }

  /**
   * Map Fabric query result to Sale interface
   */
  private mapToSale(row: any): Sale {
    return {
      id: row.Id || row.id || `${Date.now()}-${Math.random()}`,
      timestamp: row.Timestamp || row.timestamp || new Date().toISOString(),
      product: row.Product || row.product || 'Unknown Product',
      category: row.Category || row.category || 'Unknown',
      quantity: Number(row.Quantity || row.quantity || 1),
      price: Number(row.Price || row.price || 0),
      store: row.Store || row.store || 'Unknown Store',
      total: Number(row.Total || row.total || 0)
    };
  }
}

// Default configuration for Hornbach demo
export const DEFAULT_FABRIC_CONFIG: FabricConfig = (() => {
  const config = getConfiguration();
  return {
    endpoint: config.fabric.endpoint,
    database: config.fabric.database,
    isEnabled: true
  };
})();

// Singleton instance
let fabricService: FabricService | null = null;

export function getFabricService(config?: Partial<FabricConfig>): FabricService {
  if (!fabricService) {
    const finalConfig = {
      ...DEFAULT_FABRIC_CONFIG,
      ...config
    };
    fabricService = new FabricService(finalConfig);
  }
  return fabricService;
}

// Add debug helper to global scope for console debugging
if (typeof window !== 'undefined') {
  (window as any).debugInventoryAdjustments = () => {
    const service = getFabricService();
    const stats = service.getInventoryAdjustmentStats();
    console.log('🔍 Inventory Adjustment Debug Stats:', stats);
    return stats;
  };
}

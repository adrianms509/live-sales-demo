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
  
  // Inventory levels
  inventory: `
    Inventory
    | join kind=leftouter (
        SalesStream
        | where TimeGenerated >= ago(24h)
        | summarize DailySales = sum(Quantity) by ProductName
    ) on ProductName
    | extend 
        SoldToday = iif(isempty(DailySales), 0, DailySales)
    | extend
        DaysOfStock = iif(SoldToday > 0, todouble(CurrentStock) / todouble(SoldToday), 999.0)
    | extend
        Status = case(
            CurrentStock <= MinStock, "🔴 CRITICAL",
            DaysOfStock <= 3.0, "🟡 WARNING", 
            "🟢 OK"
        )
    | project 
        Product = ProductName,
        Category,
        CurrentStock,
        ReorderThreshold = MinStock,
        ReorderQuantity = MaxStock,
        Status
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

export class FabricService {
  private config: FabricConfig;
  // In-memory queue for inventory adjustments to reduce ingest rate
  private inventoryAdjustQueue: Array<{
    AdjustmentId?: string;
    Timestamp: string;
    ProductName: string;
    StoreId: string;
    DeltaQuantity: number;
  }> = [];
  private inventoryFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly INVENTORY_FLUSH_INTERVAL_MS = 1000; // 1s
  private readonly INVENTORY_FLUSH_BATCH_SIZE = 20;    // up to 20 rows per call

  constructor(config: FabricConfig) {
    // Use provided config or fall back to defaults
    this.config = {
      endpoint: config.endpoint || DEFAULT_FABRIC_CONFIG.endpoint,
      database: config.database || DEFAULT_FABRIC_CONFIG.database,
      isEnabled: config.isEnabled !== undefined ? config.isEnabled : DEFAULT_FABRIC_CONFIG.isEnabled
    };
  }

  /**
   * Execute KQL query against Fabric Event House
   */
  async executeKQLQuery(query: string): Promise<any[]> {
    if (!this.config.endpoint) {
      throw new Error('Fabric configuration is incomplete. Please check your environment variables.');
    }

    try {
      // Use proxy endpoint to avoid CORS issues
      const proxyEndpoint = getProxyEndpoint();
      const response = await fetch(`${proxyEndpoint}/api/fabric/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          endpoint: this.config.endpoint,
          database: this.config.database
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Fabric API Error: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      return this.parseFabricResponse(data);
    } catch (error: any) {
      console.error('Fabric query failed:', error);
      // Normalize error message for UI, include HTTP details when available
      const message = error?.message || 'Unknown error';
      throw new Error(`Fabric query failed: ${message}`);
    }
  }

  /**
   * Record an inventory adjustment into Fabric (negative delta for sales)
   * This posts a single row to the proxy ingestion endpoint.
   */
  // Track processed adjustments to prevent duplicates
  private processedAdjustments = new Set<string>();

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
    
    // Mark as processed
    this.processedAdjustments.add(dedupeKey);
    
    // Clean up old entries (keep last 1000 to prevent memory leak)
    if (this.processedAdjustments.size > 1000) {
      const entries = Array.from(this.processedAdjustments);
      this.processedAdjustments.clear();
      entries.slice(-500).forEach(key => this.processedAdjustments.add(key));
    }

    console.log('📝 Recording inventory adjustment:', { 
      adjustmentId: dedupeKey, 
      productName, 
      store, 
      deltaQuantity,
      queueLength: this.inventoryAdjustQueue.length 
    });

    // Map store name to code if needed
    const nameToCode = new Map<string, string>(
      Object.entries(STORE_CODES).map(([code, name]) => [name, code])
    );
    const storeId = nameToCode.get(store) || store; // if already a code, keep as-is

    // Enqueue and schedule flush
    this.inventoryAdjustQueue.push({
      AdjustmentId: dedupeKey,
      Timestamp: timestamp,
      StoreId: storeId,
      ProductCode: productCode || '', // Add ProductCode field
      ProductName: productName,
      DeltaQuantity: Number(deltaQuantity)
    });

    if (!this.inventoryFlushTimer) {
      this.inventoryFlushTimer = setTimeout(() => this.flushInventoryAdjustments(), this.INVENTORY_FLUSH_INTERVAL_MS);
    }

    if (this.inventoryAdjustQueue.length >= this.INVENTORY_FLUSH_BATCH_SIZE) {
      // Fire and replace timer to avoid stacking
      if (this.inventoryFlushTimer) {
        clearTimeout(this.inventoryFlushTimer);
        this.inventoryFlushTimer = null;
      }
      this.flushInventoryAdjustments();
    }
  }

  private async flushInventoryAdjustments(retryAttempt: number = 0): Promise<void> {
    if (this.inventoryAdjustQueue.length === 0) {
      this.inventoryFlushTimer = null;
      return;
    }
    
    const proxyEndpoint = getProxyEndpoint();
    const batch = this.inventoryAdjustQueue.splice(0, this.INVENTORY_FLUSH_BATCH_SIZE);
    
    console.log(`📤 Flushing ${batch.length} inventory adjustments (attempt ${retryAttempt + 1})`);
    console.log('📋 Batch details:', batch.map(r => ({ id: r.AdjustmentId, product: r.ProductName, delta: r.DeltaQuantity })));
    
    const body: any = {
      table: 'InventoryAdjustments',
      rows: batch.map(r => ({
        AdjustmentId: r.AdjustmentId,
        Timestamp: r.Timestamp,
        StoreId: r.StoreId,
        ProductCode: r.ProductCode || '', // Match expected column order
        ProductName: r.ProductName,
        DeltaQuantity: r.DeltaQuantity
      })),
      endpoint: this.config.endpoint,
      database: this.config.database
    };

    let shouldRequeue = false;
    let batchToRequeue = batch;

    try {
      const response = await fetch(`${proxyEndpoint}/api/fabric/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const text = await response.text();
      
      if (!response.ok) {
        console.error('❌ Fabric ingest failed:', response.status, response.statusText, text?.slice(0, 500));
        
        // Only retry on specific error codes and within retry limit
        if ((response.status === 429 || response.status >= 500) && retryAttempt < 3) {
          console.warn(`⚠️ Ingest failed (${response.status}). Will retry batch with backoff...`, { retryAttempt: retryAttempt + 1 });
          shouldRequeue = true;
        } else {
          console.error(`❌ Giving up on batch after ${retryAttempt + 1} attempts. Status: ${response.status}`);
          // Remove from processed set so they can be retried later if needed
          batch.forEach(r => this.processedAdjustments.delete(r.AdjustmentId));
        }
      } else {
        console.log(`✅ Successfully ingested ${batch.length} inventory adjustment(s) on attempt ${retryAttempt + 1}`);
        // Success - don't requeue
        shouldRequeue = false;
      }
    } catch (e) {
      console.warn('❌ Network error during inventory adjustment flush:', (e as Error).message);
      
      // Only requeue on network errors within retry limit
      if (retryAttempt < 3) {
        console.warn(`⚠️ Will retry batch due to network error (attempt ${retryAttempt + 1})`);
        shouldRequeue = true;
      } else {
        console.error(`❌ Giving up on batch after ${retryAttempt + 1} network error attempts`);
        // Remove from processed set so they can be retried later if needed
        batch.forEach(r => this.processedAdjustments.delete(r.AdjustmentId));
      }
    }

    // Handle requeue with backoff
    if (shouldRequeue) {
      const backoffMs = Math.min(10000, 1000 * Math.pow(2, retryAttempt));
      console.log(`🔄 Requeuing ${batchToRequeue.length} adjustments with ${backoffMs}ms backoff`);
      
      // Put the batch back at the front (but don't add to processed set again)
      this.inventoryAdjustQueue = batchToRequeue.concat(this.inventoryAdjustQueue);
          setTimeout(() => this.flushInventoryAdjustments(retryAttempt + 1), backoffMs);
          return;
        }

      // Schedule next flush if there are remaining items
      if (this.inventoryAdjustQueue.length > 0) {
      console.log(`📋 ${this.inventoryAdjustQueue.length} adjustments remaining in queue`);
        if (this.inventoryFlushTimer) clearTimeout(this.inventoryFlushTimer);
        this.inventoryFlushTimer = setTimeout(() => this.flushInventoryAdjustments(), this.INVENTORY_FLUSH_INTERVAL_MS);
      } else {
        this.inventoryFlushTimer = null;
      console.log('✅ Inventory adjustment queue is empty');
    }
  }

  /**
   * Force-flush pending inventory adjustments (best-effort).
   */
  async flushInventoryAdjustmentsNow(): Promise<void> {
    // Trigger immediate flush without waiting for timer
    if (this.inventoryFlushTimer) {
      clearTimeout(this.inventoryFlushTimer);
      this.inventoryFlushTimer = null;
    }
    await this.flushInventoryAdjustments(0);
  }

  /** Clear all rows from InventoryAdjustments (proxy-protected) */
  async clearInventoryAdjustments(): Promise<boolean> {
    try {
      console.log('🧹 Starting clearInventoryAdjustments...');
      // Flush any pending adjustments first
      await this.flushInventoryAdjustmentsNow();
      console.log('✅ Flushed pending adjustments');
      
      const proxyEndpoint = getProxyEndpoint();
      const response = await fetch(`${proxyEndpoint}/api/fabric/clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'InventoryAdjustments',
          endpoint: this.config.endpoint,
          database: this.config.database
        })
      });
      
      const responseText = await response.text();
      console.log('🧹 Clear response:', response.status, responseText);
      
      if (!response.ok) {
        console.error('❌ Clear failed:', response.status, responseText);
        return false;
      }
      
      // Drain the local queue and cache after server clear
      this.inventoryAdjustQueue = [];
      this.processedAdjustments.clear();
      if (this.inventoryFlushTimer) {
        clearTimeout(this.inventoryFlushTimer);
        this.inventoryFlushTimer = null;
      }
      console.log('✅ Clear successful - cleared queue, cache, and timer');
      return true;
    } catch (error) {
      console.error('❌ Clear error:', error);
      return false;
    }
  }

  /**
   * Debug method to check current state
   */
  getInventoryAdjustmentStats() {
    return {
      queueLength: this.inventoryAdjustQueue.length,
      processedCount: this.processedAdjustments.size,
      hasFlushTimer: !!this.inventoryFlushTimer,
      recentProcessed: Array.from(this.processedAdjustments).slice(-10)
    };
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
   * Get sales strictly after a given timestamp (ISO string)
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
    // First, let's check what's actually in the SalesStream table
    const countQuery = `SalesStream | count`;
    const countResult = await this.executeKQLQuery(countQuery);
    console.log('🔍 Total records in SalesStream table:', countResult);

    // Check table schema
    const schemaQuery = `SalesStream | getschema | project ColumnName, DataType`;
    const schemaResult = await this.executeKQLQuery(schemaQuery);
    console.log('🔍 SalesStream table schema:', schemaResult);

    // Get sample data to see what's available
    const sampleQuery = `SalesStream | take 5`;
    const sampleResult = await this.executeKQLQuery(sampleQuery);
    console.log('🔍 Sample SalesStream data:', sampleResult);

    // Get ALL data from SalesStream table without any limits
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
    console.log('🔍 ALL Sales from Fabric:', results.length, 'total records');
    
    // Show breakdown by product
    const products = results.reduce((acc, row) => {
      const product = row.Product || row.ProductName || 'Unknown';
      acc[product] = (acc[product] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    console.log('🔍 Products breakdown:', products);
    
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
   * Parse Fabric REST API response
   */
  private parseFabricResponse(data: any): any[] {
    // Fabric REST API typically returns data in format:
    // { Tables: [{ TableName, Columns: [...], Rows: [[...]] }] }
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

// Singleton instance - always use Fabric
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
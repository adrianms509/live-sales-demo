import { Sale } from './types';
import { getConfiguration, getProxyEndpoint } from './config';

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
    | limit 100
  `,
  
  // Inventory levels
  inventory: `
    ProductMaster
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
   * Execute custom KQL query
   */
  async executeCustomQuery(kql: string): Promise<any[]> {
    return this.executeKQLQuery(kql);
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
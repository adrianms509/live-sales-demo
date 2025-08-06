import { Sale, HORNBACH_PRODUCTS, STORES } from './types';

export interface FabricConfig {
  endpoint: string;
  database: string;
  accessToken?: string;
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
    SalesEvents
    | where TimeGenerated >= ago(1h)
    | project 
        Id = tostring(SaleId),
        Timestamp = TimeGenerated,
        Product = ProductName,
        Category = ProductCategory,
        Quantity = SaleQuantity,
        Price = UnitPrice,
        Store = StoreName,
        Total = SaleQuantity * UnitPrice
    | order by Timestamp desc
    | limit 100
  `,
  
  // Inventory levels
  inventory: `
    InventoryEvents
    | where TimeGenerated >= ago(1h)
    | summarize CurrentStock = max(StockLevel) by ProductName, Category
    | join kind=inner (
        ProductMaster
        | project ProductName, ReorderThreshold = MinStock, ReorderQuantity = OrderQuantity
    ) on ProductName
    | project 
        Product = ProductName,
        Category,
        CurrentStock,
        ReorderThreshold,
        ReorderQuantity
  `,
  
  // Recent sales for specific timeframe
  recentSales: (minutes: number = 15) => `
    SalesEvents
    | where TimeGenerated >= ago(${minutes}m)
    | project 
        Id = tostring(SaleId),
        Timestamp = TimeGenerated,
        Product = ProductName,
        Category = ProductCategory,
        Quantity = SaleQuantity,
        Price = UnitPrice,
        Store = StoreName,
        Total = SaleQuantity * UnitPrice
    | order by Timestamp desc
  `
};

export class FabricService {
  private config: FabricConfig;
  private isSimulated: boolean = true;

  constructor(config: FabricConfig) {
    this.config = config;
    this.isSimulated = !config.isEnabled || !config.endpoint;
  }

  /**
   * Execute KQL query against Fabric Event House
   */
  async executeKQLQuery(query: string): Promise<any[]> {
    if (this.isSimulated) {
      return this.simulateKQLResponse(query);
    }

    try {
      const response = await fetch(`${this.config.endpoint}/v1/rest/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          db: this.config.database,
          csl: query
        })
      });

      if (!response.ok) {
        throw new Error(`Fabric query failed: ${response.statusText}`);
      }

      const data = await response.json();
      return this.parseFabricResponse(data);
    } catch (error) {
      console.warn('Fabric query failed, falling back to simulation:', error);
      this.isSimulated = true;
      return this.simulateKQLResponse(query);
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
   * Check if service is using real Fabric connection or simulation
   */
  isUsingSimulation(): boolean {
    return this.isSimulated;
  }

  /**
   * Update Fabric configuration
   */
  updateConfig(config: Partial<FabricConfig>) {
    this.config = { ...this.config, ...config };
    this.isSimulated = !this.config.isEnabled || !this.config.endpoint;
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
   * Simulate KQL response for demo purposes
   */
  private simulateKQLResponse(query: string): any[] {
    // Generate simulated data based on query type
    if (query.includes('SalesEvents')) {
      return this.generateSimulatedSales(10);
    }
    if (query.includes('InventoryEvents')) {
      return this.generateSimulatedInventory();
    }
    return [];
  }

  /**
   * Generate simulated sales data
   */
  private generateSimulatedSales(count: number): any[] {
    const sales = [];
    const now = new Date();
    
    for (let i = 0; i < count; i++) {
      const product = HORNBACH_PRODUCTS[Math.floor(Math.random() * HORNBACH_PRODUCTS.length)];
      const quantity = Math.floor(Math.random() * 5) + 1;
      const store = STORES[Math.floor(Math.random() * STORES.length)];
      const timestamp = new Date(now.getTime() - (i * 30000)); // 30 seconds apart
      
      sales.push({
        Id: `${Date.now()}-${i}`,
        Timestamp: timestamp.toISOString(),
        Product: product.name,
        Category: product.category,
        Quantity: quantity,
        Price: product.price,
        Store: store,
        Total: quantity * product.price
      });
    }
    
    return sales;
  }

  /**
   * Generate simulated inventory data
   */
  private generateSimulatedInventory(): any[] {
    return HORNBACH_PRODUCTS.map(product => ({
      Product: product.name,
      Category: product.category,
      CurrentStock: product.stock,
      ReorderThreshold: product.threshold,
      ReorderQuantity: Math.floor(product.threshold * 2.5)
    }));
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

// Default configuration for demo
export const DEFAULT_FABRIC_CONFIG: FabricConfig = {
  endpoint: '',
  database: 'HornbachPOS',
  accessToken: '',
  isEnabled: false
};

// Singleton instance
let fabricService: FabricService | null = null;

export function getFabricService(config?: FabricConfig): FabricService {
  if (!fabricService) {
    fabricService = new FabricService(config || DEFAULT_FABRIC_CONFIG);
  }
  return fabricService;
}

/**
 * Sample OneLake integration for batch data processing
 */
export class OneLakeService {
  private config: {
    accountName: string;
    containerName: string;
    accessToken?: string;
  };

  constructor(config: { accountName: string; containerName: string; accessToken?: string }) {
    this.config = config;
  }

  /**
   * Export sales data to OneLake as CSV
   */
  async exportSalesToCSV(sales: Sale[]): Promise<string> {
    const headers = ['Id', 'Timestamp', 'Product', 'Category', 'Quantity', 'Price', 'Store', 'Total'];
    const csvRows = [
      headers.join(','),
      ...sales.map(sale => [
        sale.id,
        typeof sale.timestamp === 'string' ? sale.timestamp : sale.timestamp.toISOString(),
        `"${sale.product}"`,
        sale.category,
        sale.quantity,
        sale.price,
        `"${sale.store}"`,
        sale.total
      ].join(','))
    ];
    
    return csvRows.join('\n');
  }

  /**
   * Simulate uploading to OneLake
   */
  async uploadToOneLake(csvData: string, fileName: string): Promise<{ success: boolean; url?: string }> {
    // In a real implementation, this would upload to OneLake
    console.log(`Simulating upload of ${fileName} to OneLake:`, csvData.slice(0, 200) + '...');
    
    return {
      success: true,
      url: `https://${this.config.accountName}.dfs.core.windows.net/${this.config.containerName}/${fileName}`
    };
  }
}
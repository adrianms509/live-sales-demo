/**
 * Fabric Service
 * Handles all Microsoft Fabric Event House interactions
 */

import { Sale, FabricConfiguration } from '../types';
import { STORE_CODES } from '../constants';

export interface FabricQuery {
  csl: string;
  db: string;
}

// KQL Queries for Hornbach sales data
export const KQL_QUERIES = {
  liveStream: `
    SalesStream
    | extend Store = case(
        StoreId == "HB-HAM", "${STORE_CODES['HB-HAM']}",
        StoreId == "HB-MUC", "${STORE_CODES['HB-MUC']}", 
        StoreId == "HB-BER", "${STORE_CODES['HB-BER']}",
        StoreId == "HB-KOL", "${STORE_CODES['HB-KOL']}",
        StoreId == "HB-STU", "${STORE_CODES['HB-STU']}",
        StoreId == "HB-DUS", "${STORE_CODES['HB-DUS']}",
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
  
  recentSales: (minutes: number = 15) => `
    SalesStream
    | extend Store = case(
        StoreId == "HB-HAM", "${STORE_CODES['HB-HAM']}",
        StoreId == "HB-MUC", "${STORE_CODES['HB-MUC']}", 
        StoreId == "HB-BER", "${STORE_CODES['HB-BER']}",
        StoreId == "HB-KOL", "${STORE_CODES['HB-KOL']}",
        StoreId == "HB-STU", "${STORE_CODES['HB-STU']}",
        StoreId == "HB-DUS", "${STORE_CODES['HB-DUS']}",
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
} as const;

export class FabricService {
  private config: FabricConfiguration;
  private proxyEndpoint: string;

  constructor(config: FabricConfiguration, proxyEndpoint: string) {
    this.config = config;
    this.proxyEndpoint = proxyEndpoint;
  }

  async executeKQLQuery(query: string): Promise<any[]> {
    if (!this.config.endpoint) {
      throw new Error('Fabric configuration is incomplete. Please check your environment variables.');
    }

    try {
      const response = await fetch(`${this.proxyEndpoint}/api/fabric/query`, {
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
      const message = error?.message || 'Unknown error';
      throw new Error(`Fabric query failed: ${message}`);
    }
  }

  async streamLiveSales(): Promise<Sale[]> {
    const results = await this.executeKQLQuery(KQL_QUERIES.liveStream);
    console.log('🔍 Raw Fabric results count:', results.length);
    console.log('🔍 First few results:', results.slice(0, 3));
    
    const mappedSales = results.map(row => {
      const mapped = this.mapToSale(row);
      console.log('🔍 Mapped sale:', mapped.product, 'from', mapped.store);
      return mapped;
    });
    
    console.log('🔍 Total mapped sales:', mappedSales.length);
    return mappedSales;
  }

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
          StoreId == "HB-HAM", "${STORE_CODES['HB-HAM']}",
          StoreId == "HB-MUC", "${STORE_CODES['HB-MUC']}", 
          StoreId == "HB-BER", "${STORE_CODES['HB-BER']}",
          StoreId == "HB-KOL", "${STORE_CODES['HB-KOL']}",
          StoreId == "HB-STU", "${STORE_CODES['HB-STU']}",
          StoreId == "HB-DUS", "${STORE_CODES['HB-DUS']}",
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

  async getRecentSales(minutes: number = 15): Promise<Sale[]> {
    const query = KQL_QUERIES.recentSales(minutes);
    const results = await this.executeKQLQuery(query);
    return results.map(row => this.mapToSale(row));
  }

  async executeCustomQuery(kql: string): Promise<any[]> {
    return this.executeKQLQuery(kql);
  }

  isConnected(): boolean {
    return !!(this.config.endpoint && this.config.isEnabled);
  }

  updateConfig(config: Partial<FabricConfiguration>) {
    this.config = { ...this.config, ...config };
  }

  private parseFabricResponse(data: any): any[] {
    console.log('🔍 Raw Fabric response:', JSON.stringify(data, null, 2));
    
    if (data.Tables && data.Tables.length > 0) {
      const table = data.Tables[0];
      const columns = table.Columns || [];
      const rows = table.Rows || [];
      
      console.log('🔍 Fabric columns:', columns.map(c => c.ColumnName));
      console.log('🔍 Fabric rows count:', rows.length);

      const parsed = rows.map((row: any[]) => {
        const obj: any = {};
        columns.forEach((col: any, index: number) => {
          obj[col.ColumnName] = row[index];
        });
        return obj;
      });
      
      console.log('🔍 Parsed objects:', parsed);
      return parsed;
    }
    console.log('🔍 No data tables found in response');
    return [];
  }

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



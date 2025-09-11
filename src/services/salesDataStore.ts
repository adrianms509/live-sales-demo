/**
 * Sales Data Store Service
 * High-performance persistence layer for sales data using IndexedDB
 * with fallback to localStorage for compatibility
 */

import { Sale } from '../types';

interface DashboardMetrics {
  totalRevenue: number;
  totalSales: number;
  totalUnits: number;
  avgOrderValue: number;
  lastCalculated: Date;
  topProducts: Array<{ product: string; revenue: number; units: number }>;
  storePerformance: Record<string, { revenue: number; count: number }>;
}

interface SalesDataStore {
  // Core operations
  addSales(sales: Sale[]): Promise<void>;
  getSalesRange(limit?: number, offset?: number): Promise<Sale[]>;
  getAllSales(): Promise<Sale[]>;
  getTotalCount(): Promise<number>;
  clearAllSales(): Promise<void>;
  
  // Performance optimizations
  getMetricsCache(): Promise<DashboardMetrics | null>;
  updateMetricsCache(metrics: DashboardMetrics): Promise<void>;
  
  // Maintenance
  clearOldData(keepDays: number): Promise<void>;
  getStorageInfo(): Promise<{ count: number; size: string; lastUpdated: Date }>;
}

class IndexedDBSalesStore implements SalesDataStore {
  private dbName = 'HornbachSalesDB';
  private version = 1;
  private salesStoreName = 'sales';
  private metricsStoreName = 'metrics';
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Sales store
        if (!db.objectStoreNames.contains(this.salesStoreName)) {
          const salesStore = db.createObjectStore(this.salesStoreName, { keyPath: 'id' });
          salesStore.createIndex('timestamp', 'timestamp', { unique: false });
          salesStore.createIndex('store', 'store', { unique: false });
          salesStore.createIndex('product', 'product', { unique: false });
        }
        
        // Metrics cache store
        if (!db.objectStoreNames.contains(this.metricsStoreName)) {
          db.createObjectStore(this.metricsStoreName, { keyPath: 'key' });
        }
      };
    });
  }

  private async ensureDB(): Promise<IDBDatabase> {
    if (!this.db) {
      await this.init();
    }
    return this.db!;
  }

  async addSales(sales: Sale[]): Promise<void> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName], 'readwrite');
    const store = transaction.objectStore(this.salesStoreName);
    
    // Add sales in batch
    const promises = sales.map(sale => {
      return new Promise<void>((resolve, reject) => {
        const request = store.put({
          ...sale,
          timestamp: new Date(sale.timestamp).toISOString(),
          _indexed: new Date().toISOString()
        });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    });
    
    await Promise.all(promises);
    console.log(`📦 Persisted ${sales.length} sales to IndexedDB`);
  }

  async getSalesRange(limit: number = 1000, offset: number = 0): Promise<Sale[]> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName], 'readonly');
    const store = transaction.objectStore(this.salesStoreName);
    const index = store.index('timestamp');
    
    return new Promise((resolve, reject) => {
      const sales: Sale[] = [];
      let count = 0;
      let skipped = 0;
      
      // Get sales in reverse chronological order
      const request = index.openCursor(null, 'prev');
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        
        if (!cursor || count >= limit) {
          resolve(sales);
          return;
        }
        
        if (skipped < offset) {
          skipped++;
          cursor.continue();
          return;
        }
        
        const sale = cursor.value;
        sales.push({
          ...sale,
          timestamp: new Date(sale.timestamp)
        });
        
        count++;
        cursor.continue();
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  async getAllSales(): Promise<Sale[]> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName], 'readonly');
    const store = transaction.objectStore(this.salesStoreName);
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const sales = request.result.map((sale: any) => ({
          ...sale,
          timestamp: new Date(sale.timestamp)
        }));
        resolve(sales);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getTotalCount(): Promise<number> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName], 'readonly');
    const store = transaction.objectStore(this.salesStoreName);
    
    return new Promise((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async clearAllSales(): Promise<void> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName, this.metricsStoreName], 'readwrite');
    
    const salesStore = transaction.objectStore(this.salesStoreName);
    const metricsStore = transaction.objectStore(this.metricsStoreName);
    
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        const request = salesStore.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }),
      new Promise<void>((resolve, reject) => {
        const request = metricsStore.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })
    ]);
    
    console.log('🗑️ Cleared all sales data from IndexedDB');
  }

  async getMetricsCache(): Promise<DashboardMetrics | null> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.metricsStoreName], 'readonly');
    const store = transaction.objectStore(this.metricsStoreName);
    
    return new Promise((resolve, reject) => {
      const request = store.get('dashboard');
      request.onsuccess = () => {
        const result = request.result;
        if (result && result.metrics) {
          resolve({
            ...result.metrics,
            lastCalculated: new Date(result.metrics.lastCalculated)
          });
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async updateMetricsCache(metrics: DashboardMetrics): Promise<void> {
    const db = await this.ensureDB();
    const transaction = db.transaction([this.metricsStoreName], 'readwrite');
    const store = transaction.objectStore(this.metricsStoreName);
    
    return new Promise((resolve, reject) => {
      const request = store.put({
        key: 'dashboard',
        metrics: {
          ...metrics,
          lastCalculated: new Date().toISOString()
        }
      });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearOldData(keepDays: number): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - keepDays);
    
    const db = await this.ensureDB();
    const transaction = db.transaction([this.salesStoreName], 'readwrite');
    const store = transaction.objectStore(this.salesStoreName);
    const index = store.index('timestamp');
    
    return new Promise((resolve, reject) => {
      const range = IDBKeyRange.upperBound(cutoffDate.toISOString());
      const request = index.openCursor(range);
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        } else {
          console.log(`🧹 Cleared sales data older than ${keepDays} days`);
          resolve();
        }
      };
      
      request.onerror = () => reject(request.error);
    });
  }

  async getStorageInfo(): Promise<{ count: number; size: string; lastUpdated: Date }> {
    const count = await this.getTotalCount();
    const sales = await this.getSalesRange(1); // Get most recent sale
    
    // Estimate size (rough calculation)
    const estimatedSize = count * 200; // ~200 bytes per sale
    const sizeStr = estimatedSize > 1024 * 1024 
      ? `${(estimatedSize / (1024 * 1024)).toFixed(1)} MB`
      : `${(estimatedSize / 1024).toFixed(1)} KB`;
    
    return {
      count,
      size: sizeStr,
      lastUpdated: sales.length > 0 ? new Date(sales[0].timestamp) : new Date()
    };
  }
}

// Fallback localStorage implementation
class LocalStorageSalesStore implements SalesDataStore {
  private salesKey = 'persistent-sales-data';
  private metricsKey = 'dashboard-metrics-cache';

  async addSales(sales: Sale[]): Promise<void> {
    try {
      const existing = await this.getAllSales();
      const combined = [...sales, ...existing];
      
      // Remove duplicates and limit size
      const unique = combined.filter((sale, index, arr) =>
        arr.findIndex(s => s.id === sale.id) === index
      ).slice(0, 5000); // Limit to 5000 sales for localStorage
      
      localStorage.setItem(this.salesKey, JSON.stringify(unique));
      console.log(`📦 Persisted ${sales.length} sales to localStorage`);
    } catch (error) {
      console.error('Failed to save sales to localStorage:', error);
    }
  }

  async getSalesRange(limit: number = 1000, offset: number = 0): Promise<Sale[]> {
    const all = await this.getAllSales();
    return all.slice(offset, offset + limit);
  }

  async getAllSales(): Promise<Sale[]> {
    try {
      const data = localStorage.getItem(this.salesKey);
      if (!data) return [];
      
      const sales = JSON.parse(data);
      return sales.map((sale: any) => ({
        ...sale,
        timestamp: new Date(sale.timestamp)
      }));
    } catch (error) {
      console.error('Failed to load sales from localStorage:', error);
      return [];
    }
  }

  async getTotalCount(): Promise<number> {
    const sales = await this.getAllSales();
    return sales.length;
  }

  async clearAllSales(): Promise<void> {
    localStorage.removeItem(this.salesKey);
    localStorage.removeItem(this.metricsKey);
    console.log('🗑️ Cleared all sales data from localStorage');
  }

  async getMetricsCache(): Promise<DashboardMetrics | null> {
    try {
      const data = localStorage.getItem(this.metricsKey);
      if (!data) return null;
      
      const metrics = JSON.parse(data);
      return {
        ...metrics,
        lastCalculated: new Date(metrics.lastCalculated)
      };
    } catch (error) {
      console.error('Failed to load metrics cache:', error);
      return null;
    }
  }

  async updateMetricsCache(metrics: DashboardMetrics): Promise<void> {
    try {
      localStorage.setItem(this.metricsKey, JSON.stringify({
        ...metrics,
        lastCalculated: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Failed to save metrics cache:', error);
    }
  }

  async clearOldData(keepDays: number): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - keepDays);
    
    const sales = await this.getAllSales();
    const filtered = sales.filter(sale => new Date(sale.timestamp) > cutoffDate);
    
    localStorage.setItem(this.salesKey, JSON.stringify(filtered));
    console.log(`🧹 Cleared sales data older than ${keepDays} days`);
  }

  async getStorageInfo(): Promise<{ count: number; size: string; lastUpdated: Date }> {
    const sales = await this.getAllSales();
    const dataStr = localStorage.getItem(this.salesKey) || '';
    const sizeBytes = new Blob([dataStr]).size;
    const sizeStr = sizeBytes > 1024 * 1024 
      ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : `${(sizeBytes / 1024).toFixed(1)} KB`;
    
    return {
      count: sales.length,
      size: sizeStr,
      lastUpdated: sales.length > 0 ? new Date(sales[0].timestamp) : new Date()
    };
  }
}

// Factory function to get the best available store
let storeInstance: SalesDataStore | null = null;

export async function getSalesDataStore(): Promise<SalesDataStore> {
  if (storeInstance) return storeInstance;
  
  // Try IndexedDB first, fallback to localStorage
  if ('indexedDB' in window) {
    try {
      const indexedStore = new IndexedDBSalesStore();
      await indexedStore.init();
      storeInstance = indexedStore;
      console.log('📊 Using IndexedDB for sales persistence');
    } catch (error) {
      console.warn('IndexedDB failed, falling back to localStorage:', error);
      storeInstance = new LocalStorageSalesStore();
      console.log('📊 Using localStorage for sales persistence');
    }
  } else {
    storeInstance = new LocalStorageSalesStore();
    console.log('📊 Using localStorage for sales persistence');
  }
  
  return storeInstance;
}

export type { SalesDataStore, DashboardMetrics };


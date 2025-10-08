/**
 * Persistent Sales Hook
 * Manages sales data with high-performance persistence layer
 * Combines real-time streaming with reliable data storage
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Sale } from '../types';
import { getSalesDataStore, SalesDataStore, DashboardMetrics } from '../services/salesDataStore';

interface UsePersistentSalesOptions {
  enableMetricsCache?: boolean;
  maxInMemorySales?: number;
  autoSaveInterval?: number; // ms
}

interface UsePersistentSalesReturn {
  // Data access
  sales: Sale[];
  totalCount: number;
  isLoading: boolean;
  
  // Operations
  addSale: (sale: Sale) => Promise<void>;
  addSales: (sales: Sale[]) => Promise<void>;
  loadMoreSales: () => Promise<void>;
  clearAllSales: () => Promise<void>;
  
  // Performance
  metricsCache: DashboardMetrics | null;
  updateMetricsCache: (metrics: DashboardMetrics) => Promise<void>;
  refreshFromStorage: () => Promise<void>;
  
  // Info
  storageInfo: { count: number; size: string; lastUpdated: Date } | null;
  hasMore: boolean;
}

export function usePersistentSales(options: UsePersistentSalesOptions = {}): UsePersistentSalesReturn {
  const {
    enableMetricsCache = true,
    maxInMemorySales = 1000,
    autoSaveInterval = 5000 // 5 seconds
  } = options;

  // State
  const [sales, setSales] = useState<Sale[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [metricsCache, setMetricsCache] = useState<DashboardMetrics | null>(null);
  const [storageInfo, setStorageInfo] = useState<{ count: number; size: string; lastUpdated: Date } | null>(null);
  const [currentOffset, setCurrentOffset] = useState(0);

  // Refs
  const storeRef = useRef<SalesDataStore | null>(null);
  const pendingSalesRef = useRef<Sale[]>([]);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize store
  useEffect(() => {
    async function initStore() {
      try {
        setIsLoading(true);
        storeRef.current = await getSalesDataStore();
        
        // Load initial data
        await loadInitialData();
        
        // Load metrics cache if enabled
        if (enableMetricsCache) {
          const cached = await storeRef.current.getMetricsCache();
          setMetricsCache(cached);
        }
        
        // Get storage info
        const info = await storeRef.current.getStorageInfo();
        setStorageInfo(info);
        
      } catch (error) {
        console.error('Failed to initialize sales store:', error);
      } finally {
        setIsLoading(false);
      }
    }

    initStore();
  }, [enableMetricsCache]);

  // Auto-save pending sales
  useEffect(() => {
    if (autoSaveInterval > 0) {
      const interval = setInterval(async () => {
        if (pendingSalesRef.current.length > 0) {
          await savePendingSales();
        }
      }, autoSaveInterval);

      return () => clearInterval(interval);
    }
  }, [autoSaveInterval]);

  // Save pending sales on unmount
  useEffect(() => {
    return () => {
      if (pendingSalesRef.current.length > 0) {
        savePendingSales();
      }
    };
  }, []);

  const loadInitialData = async () => {
    if (!storeRef.current) return;
    
    try {
      const [initialSales, count] = await Promise.all([
        storeRef.current.getSalesRange(maxInMemorySales, 0),
        storeRef.current.getTotalCount()
      ]);
      
      setSales(initialSales);
      setTotalCount(count);
      setCurrentOffset(initialSales.length);
      
      console.log(`📊 Loaded ${initialSales.length} sales from storage (${count} total)`);
    } catch (error) {
      console.error('Failed to load initial sales data:', error);
    }
  };

  const savePendingSales = async () => {
    if (!storeRef.current || pendingSalesRef.current.length === 0) return;

    try {
      const salesToSave = [...pendingSalesRef.current];
      pendingSalesRef.current = [];

      await storeRef.current.addSales(salesToSave);
      
      // Update storage info
      const info = await storeRef.current.getStorageInfo();
      setStorageInfo(info);
      setTotalCount(info.count);

    } catch (error) {
      console.error('Failed to save pending sales:', error);
      // Put sales back in pending if save failed
      pendingSalesRef.current.unshift(...pendingSalesRef.current);
    }
  };

  const addSale = useCallback(async (sale: Sale) => {
    // Add to in-memory immediately for UI responsiveness
    setSales(currentSales => {
      const existing = currentSales || [];
      const isDuplicate = existing.some(s => s.id === sale.id);
      
      if (isDuplicate) return existing;
      
      // Add to beginning and limit size
      const updated = [sale, ...existing];
      return updated.slice(0, maxInMemorySales);
    });

    // Add to pending saves (will be batched)
    pendingSalesRef.current.push(sale);

    // Clear any existing timeout and set a new one for batched saving
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(async () => {
      await savePendingSales();
    }, 100); // 100ms debounce for batching

  }, [maxInMemorySales]);

  const addSales = useCallback(async (newSales: Sale[]) => {
    if (newSales.length === 0) return;

    // Add to in-memory immediately
    setSales(currentSales => {
      const existing = currentSales || [];
      const combined = [...newSales, ...existing];
      
      // Remove duplicates and limit size
      const unique = combined.filter((sale, index, arr) =>
        arr.findIndex(s => s.id === sale.id) === index
      );
      
      return unique.slice(0, maxInMemorySales);
    });

    // Add to pending saves
    pendingSalesRef.current.push(...newSales);

    // Save immediately for bulk operations
    await savePendingSales();

  }, [maxInMemorySales]);

  const loadMoreSales = useCallback(async () => {
    if (!storeRef.current || isLoading) return;

    try {
      setIsLoading(true);
      const moreSales = await storeRef.current.getSalesRange(
        maxInMemorySales, 
        currentOffset
      );

      if (moreSales.length > 0) {
        setSales(current => [...current, ...moreSales]);
        setCurrentOffset(prev => prev + moreSales.length);
        console.log(`📊 Loaded ${moreSales.length} more sales (offset: ${currentOffset})`);
      }

    } catch (error) {
      console.error('Failed to load more sales:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentOffset, maxInMemorySales, isLoading]);

  const clearAllSales = useCallback(async () => {
    if (!storeRef.current) return;

    try {
      await storeRef.current.clearAllSales();
      setSales([]);
      setTotalCount(0);
      setCurrentOffset(0);
      setMetricsCache(null);
      pendingSalesRef.current = [];
      
      const info = await storeRef.current.getStorageInfo();
      setStorageInfo(info);
      
      console.log('🗑️ Cleared all sales data');
    } catch (error) {
      console.error('Failed to clear sales data:', error);
    }
  }, []);

  const updateMetricsCache = useCallback(async (metrics: DashboardMetrics) => {
    if (!storeRef.current || !enableMetricsCache) return;

    try {
      await storeRef.current.updateMetricsCache(metrics);
      setMetricsCache(metrics);
    } catch (error) {
      console.error('Failed to update metrics cache:', error);
    }
  }, [enableMetricsCache]);

  const refreshFromStorage = useCallback(async () => {
    if (!storeRef.current) return;

    try {
      setIsLoading(true);
      await loadInitialData();
      
      if (enableMetricsCache) {
        const cached = await storeRef.current.getMetricsCache();
        setMetricsCache(cached);
      }
      
      const info = await storeRef.current.getStorageInfo();
      setStorageInfo(info);
      
    } catch (error) {
      console.error('Failed to refresh from storage:', error);
    } finally {
      setIsLoading(false);
    }
  }, [enableMetricsCache]);

  const hasMore = currentOffset < totalCount;

  return {
    // Data access
    sales,
    totalCount,
    isLoading,
    
    // Operations
    addSale,
    addSales,
    loadMoreSales,
    clearAllSales,
    
    // Performance
    metricsCache,
    updateMetricsCache,
    refreshFromStorage,
    
    // Info
    storageInfo,
    hasMore
  };
}

export type { UsePersistentSalesReturn, UsePersistentSalesOptions };


/**
 * TypeScript Type Definitions
 * Centralized type definitions for the application
 */

// Re-export existing types
export * from '../lib/types';

// Fabric configuration type
export interface FabricConfiguration {
  endpoint: string;
  database: string;
  accessToken?: string;
}

// Sales related types
export interface Sale {
  id: string;
  timestamp: Date | string; // Allow both for flexibility
  product: string;
  category: string;
  quantity: number;
  price: number;
  store: string;
  total: number;
}

// Dashboard types
export interface MetricTrend {
  current: number;
  previous: number;
  percentage: number;
}

export interface StorePerformance {
  store: string;
  revenue: number;
  salesCount: number;
  averageOrderValue: number;
}

export interface ProductPerformance {
  product: string;
  category: string;
  revenue: number;
  unitsSold: number;
}

// Re-export configuration types from lib/config
export type { AppConfig } from '../lib/config';

// Component prop types
export interface SalesStreamProps {
  onNewSale: (sale: Sale) => void;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
  recentSales: Sale[];
}

export interface DashboardMetricsProps {
  sales: Sale[];
}

export interface AgentProps {
  sales: Sale[];
}



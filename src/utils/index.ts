/**
 * Utility Functions
 * Reusable helper functions used throughout the application
 */

// Re-export existing utils
export * from '../lib/utils';

// Sales utilities
export function generateSaleId(): string {
  return `DEMO-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
}

export function calculateTrend(recent: number[], previous: number[]): number {
  if (previous.length === 0) return 0;
  
  const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
  const previousAvg = previous.reduce((sum, val) => sum + val, 0) / previous.length;
  
  return previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;
}

// Formatting utilities
export function formatCurrency(amount: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(number: number, locale = 'de-DE'): string {
  return number.toLocaleString(locale);
}

// Date utilities
export function isWithinTimeWindow(timestamp: string, windowMinutes: number): boolean {
  const saleTime = new Date(timestamp);
  const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000);
  return saleTime >= windowStart;
}

export function formatTimeAgo(timestamp: string): string {
  const now = new Date();
  const saleTime = new Date(timestamp);
  const diffMs = now.getTime() - saleTime.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

// Array utilities
export function deduplicate<T>(array: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>();
  return array.filter(item => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function groupBy<T, K extends string | number>(
  array: T[],
  keyFn: (item: T) => K
): Record<K, T[]> {
  return array.reduce((groups, item) => {
    const key = keyFn(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {} as Record<K, T[]>);
}



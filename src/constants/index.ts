/**
 * Application Constants
 * Centralized configuration values and constants
 */

// Store configuration
export const STORES = {
  HAMBURG: 'Hamburg',
  MUENCHEN: 'München',
  BERLIN: 'Berlin',
  KOELN: 'Köln',
  STUTTGART: 'Stuttgart',
  DUESSELDORF: 'Düsseldorf',
} as const;

export const STORE_CODES = {
  'HB-HAM': STORES.HAMBURG,
  'HB-MUC': STORES.MUENCHEN,
  'HB-BER': STORES.BERLIN,
  'HB-KOL': STORES.KOELN,
  'HB-STU': STORES.STUTTGART,
  'HB-DUS': STORES.DUESSELDORF,
} as const;

// Inverse mapping helper for code -> name and name -> code use cases
export const STORE_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(STORE_CODES).map(([code, name]) => [name, code])
);

// Product categories
export const CATEGORIES = {
  TOOLS: 'Werkzeuge',
  FASTENERS: 'Befestigung',
  PAINT: 'Malerbedarf',
  ELECTRICAL: 'Elektro',
} as const;

// Demo products removed - now using live data from Fabric

// Timing constants
export const TIMING = {
  SALES_STREAM_INTERVAL: 2500, // ms between sales in demo (slower stream)
  INITIAL_LOAD_DELAY: 400,     // ms between initial sales loading (faster for better UX)
  TREND_WINDOW_SIZE: 10,       // number of sales for trend calculation
  UI_UPDATE_DELAY: 150,        // ms delay for UI updates
  EMPTY_BACKOFF_MS: 10000,     // backoff when polling returns no data repeatedly
} as const;

// UI constants
export const UI = {
  MAX_VISIBLE_SALES: 20,      // max sales shown in stream
  SALES_COUNTER_LIMIT: null,  // no limit on sales counter
} as const;



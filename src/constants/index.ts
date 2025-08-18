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

// Product categories
export const CATEGORIES = {
  TOOLS: 'Werkzeuge',
  FASTENERS: 'Befestigung',
  PAINT: 'Malerbedarf',
  ELECTRICAL: 'Elektro',
} as const;

// Demo products for simulation
export const DEMO_PRODUCTS = [
  'Bosch Akkuschrauber PSR 18',
  'Holzschrauben 4x40mm (100 Stk)',
  'Dispersionsfarbe weiß 10L',
  'Kabeltrommel 25m',
  'Makita Schlagbohrmaschine',
  'Spax Universalschrauben',
  'Gipskartonplatten 12.5mm',
  'Isolierband schwarz',
  'Hammer 500g',
  'Maßband 5m',
] as const;

// Timing constants
export const TIMING = {
  SALES_STREAM_INTERVAL: 500, // ms between sales in demo
  INITIAL_LOAD_DELAY: 500,    // ms between initial sales loading
  TREND_WINDOW_SIZE: 10,      // number of sales for trend calculation
} as const;

// UI constants
export const UI = {
  MAX_VISIBLE_SALES: 20,      // max sales shown in stream
  SALES_COUNTER_LIMIT: null,  // no limit on sales counter
} as const;



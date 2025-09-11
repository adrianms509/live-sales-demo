export interface Sale {
  id: string;
  timestamp: Date | string; // Allow both Date and string to handle KV serialization
  product: string;
  category: string;
  quantity: number;
  price: number;
  store: string;
  total: number;
}

export interface InventoryItem {
  product: string;
  category: string;
  currentStock: number;
  reorderThreshold: number;
  reorderQuantity: number;
  lastReordered?: Date | string; // Allow both Date and string to handle KV serialization
}

export interface AgentAction {
  id: string;
  timestamp: Date | string; // Allow both Date and string to handle KV serialization
  type: 'reorder' | 'alert' | 'analysis';
  product?: string;
  message: string;
  reasoning: string;
  confidence: number;
}

export interface StoreMetrics {
  totalSales: number;
  salesCount: number;
  topProducts: Array<{ product: string; sales: number; revenue: number }>;
  recentActions: AgentAction[];
}

// Hardcoded products removed - now using live data from Fabric

export const STORES = [
  "Hornbach Hamburg",
  "Hornbach München", 
  "Hornbach Berlin",
  "Hornbach Köln",
  "Hornbach Stuttgart",
  "Hornbach Düsseldorf"
];

export function generateRandomSale(): Sale {
  const product = HORNBACH_PRODUCTS[Math.floor(Math.random() * HORNBACH_PRODUCTS.length)];
  const quantity = Math.floor(Math.random() * 5) + 1;
  const store = STORES[Math.floor(Math.random() * STORES.length)];
  
  return {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    timestamp: new Date(),
    product: product.name,
    category: product.category,
    quantity,
    price: product.price,
    store,
    total: quantity * product.price
  };
}
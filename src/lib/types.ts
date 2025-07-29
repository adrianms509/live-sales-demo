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

export const HORNBACH_PRODUCTS = [
  { name: "Bosch Akkuschrauber PSR 18", category: "Werkzeuge", price: 89.99, stock: 45, threshold: 10 },
  { name: "Makita Schlagbohrmaschine", category: "Werkzeuge", price: 149.99, stock: 23, threshold: 8 },
  { name: "Holzschrauben 4x40mm (100 Stk)", category: "Befestigung", price: 12.99, stock: 156, threshold: 50 },
  { name: "Spax Universalschrauben", category: "Befestigung", price: 18.49, stock: 89, threshold: 30 },
  { name: "Isolierband schwarz", category: "Elektro", price: 4.99, stock: 78, threshold: 25 },
  { name: "Kabel NYM-J 3x1,5", category: "Elektro", price: 2.89, stock: 234, threshold: 100 },
  { name: "Gipskartonplatten 12,5mm", category: "Baustoffe", price: 8.95, stock: 67, threshold: 20 },
  { name: "Silikon transparent", category: "Dichtmittel", price: 6.99, stock: 34, threshold: 15 },
  { name: "Hammer 500g", category: "Werkzeuge", price: 24.99, stock: 28, threshold: 12 },
  { name: "Sägeblätter Set", category: "Werkzeuge", price: 19.99, stock: 41, threshold: 15 },
  { name: "Dübel Fischer S8", category: "Befestigung", price: 8.99, stock: 92, threshold: 40 },
  { name: "Farbrolle 18cm", category: "Malerbedarf", price: 7.49, stock: 56, threshold: 20 },
  { name: "Dispersionsfarbe weiß 10L", category: "Malerbedarf", price: 39.99, stock: 18, threshold: 8 },
  { name: "Malerkrepp 30mm", category: "Malerbedarf", price: 4.49, stock: 73, threshold: 25 },
  { name: "Kabeltrommel 25m", category: "Elektro", price: 45.99, stock: 12, threshold: 6 }
];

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
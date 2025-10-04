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

// Reordering system types
export interface InventoryStatus {
  productName: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  needsReorder: boolean;
  lastUpdated: Date | string;
}

export interface ReorderRequest {
  id: string;
  productName: string;
  requestedQuantity: number;
  currentStock: number;
  minStock: number;
  timestamp: Date | string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  reasoning: string;
}

// Purchase Order interface for Fabric PurchaseOrders table
export interface PurchaseOrder {
  orderId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  supplierId: string;
  supplierName: string;
  orderDate: Date | string;
  expectedDeliveryDate: Date | string;
  actualDeliveryDate?: Date | string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  reasonCode: string;
  createdBy: string;
  notes: string;
}

// Master Inventory interface for Fabric Inventory table
export interface InventoryMaster {
  productId: string;
  productName: string;
  productCode: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitCost: number;
  supplierId: string;
  supplierName: string;
  leadTimeDays: number;
  lastUpdated: Date | string;
  createdDate: Date | string;
  isActive: boolean;
}

// Supplier information
export interface Supplier {
  id: string;
  name: string;
  contactEmail: string;
  contactPhone: string;
  leadTimeDays: number;
  reliabilityScore: number; // 0-100
  categories: string[];
}

export const STORES = [
  "Hornbach Hamburg",
  "Hornbach München", 
  "Hornbach Berlin",
  "Hornbach Köln",
  "Hornbach Stuttgart",
  "Hornbach Düsseldorf"
];
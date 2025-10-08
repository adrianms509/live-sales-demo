import { getFabricService } from '../lib/fabric';
import { PurchaseOrder, InventoryMaster, Supplier } from '../lib/types';

// Demo suppliers for the system
const DEMO_SUPPLIERS: Supplier[] = [
  {
    id: 'SUP001',
    name: 'Hornbach Supply Co.',
    contactEmail: 'orders@hornbach-supply.com',
    contactPhone: '+49-123-456-7890',
    leadTimeDays: 3,
    reliabilityScore: 95,
    categories: ['Tools', 'Hardware', 'Garden']
  },
  {
    id: 'SUP002', 
    name: 'Industrial Tools GmbH',
    contactEmail: 'sales@industrial-tools.de',
    contactPhone: '+49-987-654-3210',
    leadTimeDays: 5,
    reliabilityScore: 88,
    categories: ['Tools', 'Industrial']
  },
  {
    id: 'SUP003',
    name: 'Home & Garden Distributors',
    contactEmail: 'procurement@hg-dist.com',
    contactPhone: '+49-555-123-4567',
    leadTimeDays: 7,
    reliabilityScore: 82,
    categories: ['Garden', 'Home', 'Lighting']
  }
];

export class OrderManagementService {
  private suppliers: Supplier[] = DEMO_SUPPLIERS;

  constructor() {
    console.log('📦 Order Management Service initialized');
  }

  /**
   * Create a new purchase order and store it in Fabric
   */
  async createPurchaseOrder(params: {
    productName: string;
    productCode?: string;
    quantity: number;
    reasonCode: string;
    priority?: 'low' | 'medium' | 'high' | 'critical';
    notes?: string;
  }): Promise<PurchaseOrder> {
    const { productName, productCode, quantity, reasonCode, priority = 'medium', notes = '' } = params;
    
    // Find appropriate supplier (for demo, just use the first one that matches categories)
    const supplier = this.findSupplierForProduct(productName);
    
    // Generate order details
    const orderId = `PO-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const unitCost = this.estimateUnitCost(productName);
    const totalCost = unitCost * quantity;
    const orderDate = new Date();
    const expectedDeliveryDate = new Date();
    expectedDeliveryDate.setDate(orderDate.getDate() + supplier.leadTimeDays);

    const purchaseOrder: PurchaseOrder = {
      orderId,
      productName,
      productCode: productCode || this.generateProductCode(productName),
      quantity,
      unitCost,
      totalCost,
      supplierId: supplier.id,
      supplierName: supplier.name,
      orderDate,
      expectedDeliveryDate,
      status: 'pending',
      priority,
      reasonCode,
      createdBy: 'ReorderingAgent',
      notes
    };

    // Store in Fabric PurchaseOrders table
    await this.storePurchaseOrderInFabric(purchaseOrder);
    
    console.log(`✅ Purchase order created: ${orderId} for ${quantity}x ${productName}`);
    
    // Simulate order processing after a delay
    setTimeout(() => {
      this.processOrder(orderId);
    }, 2000);

    return purchaseOrder;
  }

  /**
   * Store purchase order in Fabric PurchaseOrders table
   */
  private async storePurchaseOrderInFabric(order: PurchaseOrder): Promise<void> {
    try {
      const fabricService = getFabricService();
      
      // For now, we'll use the proxy endpoint to ingest data
      // In a real system, you'd have a proper ingestion pipeline
      const proxyEndpoint = 'http://localhost:3001'; // Should be configurable
      
      const response = await fetch(`${proxyEndpoint}/api/fabric/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'PurchaseOrders',
          rows: [{
            OrderId: order.orderId,
            ProductName: order.productName,
            ProductCode: order.productCode,
            Quantity: order.quantity,
            UnitCost: order.unitCost,
            TotalCost: order.totalCost,
            SupplierId: order.supplierId,
            SupplierName: order.supplierName,
            OrderDate: order.orderDate instanceof Date ? order.orderDate.toISOString() : order.orderDate,
            ExpectedDeliveryDate: order.expectedDeliveryDate instanceof Date ? order.expectedDeliveryDate.toISOString() : order.expectedDeliveryDate,
            ActualDeliveryDate: order.actualDeliveryDate ? (order.actualDeliveryDate instanceof Date ? order.actualDeliveryDate.toISOString() : order.actualDeliveryDate) : '',
            Status: order.status,
            Priority: order.priority,
            ReasonCode: order.reasonCode,
            CreatedBy: order.createdBy,
            Notes: order.notes
          }]
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to store purchase order: ${response.status}`);
      }

      console.log(`📝 Purchase order ${order.orderId} stored in Fabric`);
    } catch (error) {
      console.error('❌ Failed to store purchase order in Fabric:', error);
      throw error;
    }
  }

  /**
   * Process an order (simulate order lifecycle)
   */
  private async processOrder(orderId: string): Promise<void> {
    try {
      console.log(`🔄 Processing order ${orderId}...`);
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Update order status to processing
      await this.updateOrderStatus(orderId, 'processing');
      
      // Simulate shipping delay
      setTimeout(async () => {
        await this.updateOrderStatus(orderId, 'shipped');
        
        // Simulate delivery delay
        setTimeout(async () => {
          await this.deliverOrder(orderId);
        }, 5000);
      }, 4000);
      
    } catch (error) {
      console.error(`❌ Failed to process order ${orderId}:`, error);
      await this.updateOrderStatus(orderId, 'cancelled');
    }
  }

  /**
   * Mark order as delivered and update inventory
   */
  private async deliverOrder(orderId: string): Promise<void> {
    try {
      // Get order details
      const order = await this.getOrderById(orderId);
      if (!order) {
        throw new Error(`Order ${orderId} not found`);
      }

      // Update order status
      await this.updateOrderStatus(orderId, 'delivered', new Date());
      
      // Add inventory adjustment for the received goods
      const fabricService = getFabricService();
      await fabricService.recordInventoryAdjustment({
        productName: order.productName,
        store: 'WAREHOUSE',
        deltaQuantity: order.quantity,
        timestamp: new Date().toISOString(),
        adjustmentId: `delivery-${orderId}`
      });

      console.log(`✅ Order ${orderId} delivered - ${order.quantity}x ${order.productName} added to inventory`);
    } catch (error) {
      console.error(`❌ Failed to deliver order ${orderId}:`, error);
    }
  }

  /**
   * Update order status in Fabric
   */
  private async updateOrderStatus(
    orderId: string, 
    status: PurchaseOrder['status'], 
    deliveryDate?: Date
  ): Promise<void> {
    try {
      // In a real system, you'd update the record in place
      // For this demo, we'll just log the status change
      console.log(`📋 Order ${orderId} status updated to: ${status.toUpperCase()}`);
      
      if (deliveryDate) {
        console.log(`📅 Delivery date recorded: ${deliveryDate.toISOString()}`);
      }
    } catch (error) {
      console.error('❌ Failed to update order status:', error);
    }
  }

  /**
   * Get order by ID from Fabric
   */
  private async getOrderById(orderId: string): Promise<PurchaseOrder | null> {
    try {
      const fabricService = getFabricService();
      
      const query = `
        PurchaseOrders
        | where OrderId == "${orderId}"
        | take 1
      `;
      
      const results = await fabricService.executeKQLQuery(query);
      
      if (results.length === 0) {
        return null;
      }

      const row = results[0];
      return {
        orderId: row.OrderId,
        productName: row.ProductName,
        productCode: row.ProductCode,
        quantity: row.Quantity,
        unitCost: row.UnitCost,
        totalCost: row.TotalCost,
        supplierId: row.SupplierId,
        supplierName: row.SupplierName,
        orderDate: row.OrderDate,
        expectedDeliveryDate: row.ExpectedDeliveryDate,
        actualDeliveryDate: row.ActualDeliveryDate || undefined,
        status: row.Status,
        priority: row.Priority,
        reasonCode: row.ReasonCode,
        createdBy: row.CreatedBy,
        notes: row.Notes
      };
    } catch (error) {
      console.error('❌ Failed to get order by ID:', error);
      return null;
    }
  }

  /**
   * Get recent purchase orders
   */
  async getRecentOrders(hours: number = 24): Promise<PurchaseOrder[]> {
    try {
      const fabricService = getFabricService();
      
      const query = `
      PurchaseOrders
      | extend _OrderDate = column_ifexists('OrderDate', datetime(null))
      | where isnotnull(_OrderDate) and _OrderDate >= ago(${hours}h)
      | order by _OrderDate desc
      `;
      const results = await fabricService.executeKQLQuery(query);
      
      return results.map(row => ({
        orderId: row.OrderId,
        productName: row.ProductName,
        productCode: row.ProductCode,
        quantity: row.Quantity,
        unitCost: row.UnitCost,
        totalCost: row.TotalCost,
        supplierId: row.SupplierId,
        supplierName: row.SupplierName,
        orderDate: row.OrderDate,
        expectedDeliveryDate: row.ExpectedDeliveryDate,
        actualDeliveryDate: row.ActualDeliveryDate || undefined,
        status: row.Status,
        priority: row.Priority,
        reasonCode: row.ReasonCode,
        createdBy: row.CreatedBy,
        notes: row.Notes
      }));
    } catch (error) {
      console.error('❌ Failed to get recent orders:', error);
      // If table doesn't exist, return empty array instead of failing
      if (error.message && error.message.includes('Failed to resolve table')) {
        console.warn('⚠️ PurchaseOrders table does not exist yet - returning empty results');
        return [];
      }
      return [];
    }
  }

  /**
   * Initialize inventory master data for common products
   */
  async initializeInventoryData(): Promise<void> {
    const commonProducts = [
      { name: 'Hammer', category: 'Tools', minStock: 20, maxStock: 100, unitCost: 15.99 },
      { name: 'Screwdriver Set', category: 'Tools', minStock: 15, maxStock: 75, unitCost: 24.99 },
      { name: 'Power Drill', category: 'Tools', minStock: 10, maxStock: 50, unitCost: 89.99 },
      { name: 'Garden Hose', category: 'Garden', minStock: 25, maxStock: 125, unitCost: 19.99 },
      { name: 'LED Light Bulbs', category: 'Lighting', minStock: 50, maxStock: 200, unitCost: 8.99 },
      { name: 'Paint Brush Set', category: 'Tools', minStock: 30, maxStock: 100, unitCost: 12.99 }
    ];

    for (const product of commonProducts) {
      await this.ensureProductInInventory(product);
    }
  }

  /**
   * Ensure a product exists in the inventory master table
   */
  private async ensureProductInInventory(product: {
    name: string;
    category: string;
    minStock: number;
    maxStock: number;
    unitCost: number;
  }): Promise<void> {
    try {
      const supplier = this.findSupplierForProduct(product.name);
      const productId = `PROD-${product.name.replace(/\s+/g, '-').toUpperCase()}`;
      const productCode = this.generateProductCode(product.name);

      // For demo purposes, we'll assume starting stock is somewhere between min and max
      const currentStock = Math.floor(product.minStock + (product.maxStock - product.minStock) * 0.6);

      const inventoryItem: InventoryMaster = {
        productId,
        productName: product.name,
        productCode,
        category: product.category,
        currentStock,
        minStock: product.minStock,
        maxStock: product.maxStock,
        unitCost: product.unitCost,
        supplierId: supplier.id,
        supplierName: supplier.name,
        leadTimeDays: supplier.leadTimeDays,
        lastUpdated: new Date(),
        createdDate: new Date(),
        isActive: true
      };

      console.log(`📋 Initialized inventory master for: ${product.name}`);
    } catch (error) {
      console.error(`❌ Failed to initialize inventory master for ${product.name}:`, error);
    }
  }

  /**
   * Find supplier for a product (demo logic)
   */
  private findSupplierForProduct(productName: string): Supplier {
    const productLower = productName.toLowerCase();
    
    if (productLower.includes('garden') || productLower.includes('hose')) {
      return this.suppliers.find(s => s.categories.includes('Garden')) || this.suppliers[0];
    } else if (productLower.includes('light') || productLower.includes('led')) {
      return this.suppliers.find(s => s.categories.includes('Lighting')) || this.suppliers[0];
    } else {
      return this.suppliers.find(s => s.categories.includes('Tools')) || this.suppliers[0];
    }
  }

  /**
   * Estimate unit cost for a product (demo logic)
   */
  private estimateUnitCost(productName: string): number {
    const productLower = productName.toLowerCase();
    
    if (productLower.includes('drill') || productLower.includes('power')) {
      return 89.99;
    } else if (productLower.includes('hammer')) {
      return 15.99;
    } else if (productLower.includes('screwdriver')) {
      return 24.99;
    } else if (productLower.includes('hose')) {
      return 19.99;
    } else if (productLower.includes('light') || productLower.includes('bulb')) {
      return 8.99;
    } else if (productLower.includes('paint')) {
      return 12.99;
    } else {
      // Default estimation based on product name length and randomness
      return Math.round((10 + Math.random() * 40) * 100) / 100;
    }
  }

  /**
   * Generate product code from product name
   */
  private generateProductCode(productName: string): string {
    return productName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 8)
      .padEnd(6, '0');
  }

  /**
   * Get suppliers
   */
  getSuppliers(): Supplier[] {
    return [...this.suppliers];
  }
}

// Singleton instance
let orderManagementServiceInstance: OrderManagementService | null = null;

export function getOrderManagementService(): OrderManagementService {
  if (!orderManagementServiceInstance) {
    orderManagementServiceInstance = new OrderManagementService();
  }
  return orderManagementServiceInstance;
}
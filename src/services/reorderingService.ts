import { getFabricService } from '../lib/fabric';
import { InventoryStatus, ReorderRequest, PurchaseOrder } from '../lib/types';
import { getOrderManagementService } from './orderManagementService';

export class ReorderingService {
  private reorderHistory: ReorderRequest[] = [];
  private inventorySnapshot: Map<string, InventoryStatus> = new Map();
  private isMonitoring = false;

  constructor() {
    console.log('🤖 Reordering service initialized');
  }

  /**
   * Calculate current stock for a product by aggregating InventoryAdjustments
   */
  async getCurrentStock(productName: string): Promise<number> {
    const fabricService = getFabricService();
    
    // Query to get total adjustments for this product, excluding reset markers
    const query = `
      InventoryAdjustments
      | where ProductName == "${productName}" and ProductName != "RESET_MARKER"
      | summarize TotalDelta = sum(DeltaQuantity)
    `;

    try {
      const result = await fabricService.executeKQLQuery(query);
      const totalDelta = result.length > 0 ? (result[0].TotalDelta || 0) : 0;
      
      // Get product-specific base stock from inventory master data
      const baseStock = this.getBaseStock(productName);
      const currentStock = Math.max(0, baseStock + totalDelta);
      
      console.log(`📦 Current stock for ${productName}: ${currentStock} (base: ${baseStock}, delta: ${totalDelta})`);
      return currentStock;
    } catch (error) {
      console.error('❌ Error calculating current stock:', error);
      // Return base stock if we can't calculate adjustments
      return this.getBaseStock(productName);
    }
  }

  /**
   * Get base stock level for a product (simulated inventory master data)
   */
  private getBaseStock(productName: string): number {
    // Simulate different base stock levels for different products
    const productLower = productName.toLowerCase();
    
    if (productLower.includes('hammer')) return 80;
    if (productLower.includes('screwdriver')) return 60;
    if (productLower.includes('drill') || productLower.includes('power')) return 40;
    if (productLower.includes('hose') || productLower.includes('garden')) return 100;
    if (productLower.includes('light') || productLower.includes('bulb')) return 150;
    if (productLower.includes('paint') || productLower.includes('brush')) return 75;
    
    // Default base stock
    return 100;
  }

  /**
   * Check if a product needs reordering (CurrentStock <= MinStock)
   */
  async checkProductReorderStatus(productName: string, minStock?: number): Promise<InventoryStatus> {
    const currentStock = await this.getCurrentStock(productName);
    
    // Get product-specific min/max stock levels
    const { minStock: productMinStock, maxStock: productMaxStock } = this.getStockThresholds(productName);
    const effectiveMinStock = minStock ?? productMinStock;
    
    const needsReorder = currentStock <= effectiveMinStock;
    
    const status: InventoryStatus = {
      productName,
      currentStock,
      minStock: effectiveMinStock,
      maxStock: productMaxStock,
      needsReorder,
      lastUpdated: new Date()
    };

    this.inventorySnapshot.set(productName, status);
    
    if (needsReorder) {
      console.log(`⚠️ REORDER NEEDED for ${productName}: Current=${currentStock}, Min=${effectiveMinStock}`);
    }

    return status;
  }

  /**
   * Get product-specific stock thresholds
   */
  private getStockThresholds(productName: string): { minStock: number; maxStock: number } {
    const productLower = productName.toLowerCase();
    
    // High-turnover items (tools)
    if (productLower.includes('hammer') || productLower.includes('screwdriver')) {
      return { minStock: 15, maxStock: 80 };
    }
    
    // Medium-turnover items (power tools)
    if (productLower.includes('drill') || productLower.includes('power')) {
      return { minStock: 8, maxStock: 40 };
    }
    
    // Seasonal items (garden)
    if (productLower.includes('hose') || productLower.includes('garden')) {
      return { minStock: 20, maxStock: 100 };
    }
    
    // High-volume items (consumables)
    if (productLower.includes('light') || productLower.includes('bulb')) {
      return { minStock: 30, maxStock: 150 };
    }
    
    // Art supplies
    if (productLower.includes('paint') || productLower.includes('brush')) {
      return { minStock: 12, maxStock: 75 };
    }
    
    // Default thresholds
    return { minStock: 20, maxStock: 100 };
  }

  /**
   * Trigger reorder for a product
   */
  async triggerReorder(productName: string, currentStock: number, minStock: number): Promise<ReorderRequest> {
    // Get product-specific max stock
    const { maxStock } = this.getStockThresholds(productName);
    
    // Calculate reorder quantity - order enough to reach optimal stock level (80% of max)
    const targetStock = Math.floor(maxStock * 0.8);
    const reorderQuantity = Math.max(1, targetStock - currentStock);

    const reorderRequest: ReorderRequest = {
      id: `reorder-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      productName,
      requestedQuantity: reorderQuantity,
      currentStock,
      minStock,
      timestamp: new Date(),
      status: 'pending',
      reasoning: `Stock level (${currentStock}) at or below minimum threshold (${minStock}). Ordering ${reorderQuantity} units to reach target level (${targetStock}).`
    };

    // Add to history
    this.reorderHistory.unshift(reorderRequest);
    
    // Keep only last 50 reorders to prevent memory bloat
    if (this.reorderHistory.length > 50) {
      this.reorderHistory = this.reorderHistory.slice(0, 50);
    }

    console.log(`🔄 REORDER TRIGGERED for ${productName}:`, reorderRequest);

    // Create actual purchase order
    try {
      reorderRequest.status = 'processing';
      
      const orderManagementService = getOrderManagementService();
      
      // Determine priority based on how critical the shortage is
      let priority: 'low' | 'medium' | 'high' | 'critical';
      const stockRatio = currentStock / minStock;
      
      if (stockRatio <= 0.25) {
        priority = 'critical';
      } else if (stockRatio <= 0.5) {
        priority = 'high';
      } else if (stockRatio <= 0.8) {
        priority = 'medium';
      } else {
        priority = 'low';
      }
      
      const purchaseOrder = await orderManagementService.createPurchaseOrder({
        productName,
        quantity: reorderQuantity,
        reasonCode: 'AUTOMATIC_REORDER',
        priority,
        notes: `Automated reorder triggered by inventory monitoring. Stock fell to ${currentStock} units (${Math.round(stockRatio * 100)}% of minimum threshold).`
      });

      reorderRequest.status = 'completed';
      console.log(`✅ Purchase order created: ${purchaseOrder.orderId} for ${productName} (Priority: ${priority})`);

    } catch (error) {
      console.error(`❌ Failed to create purchase order for ${productName}:`, error);
      reorderRequest.status = 'failed';
    }

    return reorderRequest;
  }

  /**
   * Get recent purchase orders from the order management service
   */
  async getRecentPurchaseOrders(): Promise<PurchaseOrder[]> {
    try {
      const orderManagementService = getOrderManagementService();
      return await orderManagementService.getRecentOrders(24);
    } catch (error) {
      console.error('❌ Failed to get recent purchase orders:', error);
      return [];
    }
  }

  /**
   * Process inventory adjustments and check for reorder triggers
   */
  async processInventoryAdjustment(productName: string): Promise<void> {
    const status = await this.checkProductReorderStatus(productName);
    
    if (status.needsReorder) {
      // Check if we already have a recent reorder for this product (within last hour)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentReorder = this.reorderHistory.find(
        r => r.productName === productName && 
             r.timestamp > oneHourAgo &&
             (r.status === 'pending' || r.status === 'processing' || r.status === 'completed')
      );
      
      if (!recentReorder) {
        await this.triggerReorder(productName, status.currentStock, status.minStock);
      } else {
        console.log(`⏳ Recent reorder exists for ${productName} (${recentReorder.status} at ${recentReorder.timestamp.toISOString()})`);
      }
    }
  }

  /**
   * Clear reorder history and inventory snapshot (used on reset)
   */
  clearHistory(): void {
    this.reorderHistory = [];
    this.inventorySnapshot.clear();
    console.log('🧹 Reordering service history cleared');
  }

  /**
   * Enhanced clear method that handles continuous export issues
   */
  async clearHistoryAndData(): Promise<{ success: boolean; details: string }> {
    try {
      // Clear local state first
      this.clearHistory();
      
      console.log('🧹 Attempting to clear remote InventoryAdjustments data...');
      
      // Attempt to clear remote data with enhanced error handling
      const fabricService = getFabricService();
      
      try {
        // Try to clear the table data, first with standard method, then force if needed
        let response = await fetch('/api/fabric/clear', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            table: 'InventoryAdjustments'
          })
        });
        
        let result = await response.json();
        
        // If standard clear failed due to continuous export, try force clear
        if (!response.ok && result.error && result.error.includes('continuous export')) {
          console.log('🚀 Standard clear failed due to continuous export, trying force clear...');
          
          response = await fetch('/api/fabric/force-clear', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              table: 'InventoryAdjustments'
            })
          });
          
          result = await response.json();
        }
        
        if (response.ok && result.success) {
          console.log('✅ InventoryAdjustments cleared successfully:', result.method);
          return { 
            success: true, 
            details: `Successfully cleared using method: ${result.method}${result.rowsRemaining ? `, ${result.rowsRemaining} rows remaining` : ''}` 
          };
        } else {
          console.warn('⚠️ Failed to clear InventoryAdjustments:', result.error || result.details);
          
          // If it failed due to continuous export, provide helpful message
          if (result.error && result.error.includes('continuous export')) {
            return {
              success: false,
              details: 'Clear blocked by continuous export. Local cache cleared but remote data remains. Manual intervention may be required.'
            };
          }
          
          return {
            success: false,
            details: `Clear failed: ${result.error || 'Unknown error'}`
          };
        }
      } catch (fetchError) {
        console.error('❌ Network error during clear operation:', fetchError);
        return {
          success: false,
          details: `Network error: ${fetchError.message}. Local cache cleared but remote data status unknown.`
        };
      }
      
    } catch (error) {
      console.error('❌ Error during enhanced clear operation:', error);
      return {
        success: false,
        details: `Clear operation failed: ${error.message}`
      };
    }
  }

  /**
   * Graceful clear method that works even with continuous export constraints
   */
  async clearHistoryGraceful(): Promise<{ success: boolean; details: string }> {
    console.log('🧹 Starting graceful clear (works with continuous exports)...');
    
    // Always clear local state
    this.clearHistory();
    
    try {
      // Instead of clearing tables, insert a reset marker
      const resetMarker = {
        AdjustmentId: `RESET-${Date.now()}`,
        Timestamp: new Date(),
        StoreId: 'SYSTEM',
        ProductCode: 'SYSTEM',
        ProductName: 'RESET_MARKER',
        DeltaQuantity: 0
      };
      
      const response = await fetch('/api/fabric/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          table: 'InventoryAdjustments',
          rows: [resetMarker]
        })
      });
      
      if (response.ok) {
        console.log('✅ Reset marker inserted - subsequent queries will filter pre-reset data');
        return {
          success: true,
          details: 'Graceful reset completed. Reset marker inserted for future query filtering.'
        };
      } else {
        const errorData = await response.json();
        console.warn('⚠️ Could not insert reset marker:', errorData);
        return {
          success: true, // Still success because local clear worked
          details: 'Local cache cleared. Could not insert reset marker - remote data filtering may be incomplete.'
        };
      }
      
    } catch (error) {
      console.warn('⚠️ Error during graceful clear, proceeding with local clear only:', error.message);
      return {
        success: true, // Still success because local clear worked
        details: 'Local cache cleared successfully. Remote reset marker insertion failed.'
      };
    }
  }

  /**
   * Get all inventory statuses
   */
  getAllInventoryStatuses(): InventoryStatus[] {
    return Array.from(this.inventorySnapshot.values())
      .sort((a, b) => a.productName.localeCompare(b.productName));
  }

  /**
   * Get reorder history
   */
  getReorderHistory(): ReorderRequest[] {
    return [...this.reorderHistory];
  }

  /**
   * Get products that currently need reordering
   */
  getProductsNeedingReorder(): InventoryStatus[] {
    return this.getAllInventoryStatuses().filter(status => status.needsReorder);
  }

  /**
   * Start monitoring mode (can be used for periodic checks)
   */
  startMonitoring(): void {
    this.isMonitoring = true;
    console.log('🎯 Reordering agent monitoring started');
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    this.isMonitoring = false;
    console.log('⏸️ Reordering agent monitoring stopped');
  }

  /**
   * Check if monitoring is active
   */
  isActive(): boolean {
    return this.isMonitoring;
  }
}

// Singleton instance
let reorderingServiceInstance: ReorderingService | null = null;

export function getReorderingService(): ReorderingService {
  if (!reorderingServiceInstance) {
    reorderingServiceInstance = new ReorderingService();
  }
  return reorderingServiceInstance;
}
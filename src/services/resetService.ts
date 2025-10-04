/**
 * Application Reset Service
 * Provides comprehensive reset functionality for all application state
 */

import { getFabricService } from '../lib/fabric';
import { getReorderingService } from './reorderingService';

export interface ResetOptions {
  clearSalesData?: boolean;
  clearInventoryAdjustments?: boolean;
  clearPurchaseOrders?: boolean;
  clearReorderingHistory?: boolean;
  clearLocalStorage?: boolean;
  verifyClearing?: boolean;
}

export interface ResetResult {
  success: boolean;
  operations: {
    salesData?: boolean;
    inventoryAdjustments?: boolean;
    purchaseOrders?: boolean;
    reorderingHistory?: boolean;
    localStorage?: boolean;
  };
  errors: string[];
  warnings: string[];
}

export class ResetService {
  private static instance: ResetService;

  static getInstance(): ResetService {
    if (!ResetService.instance) {
      ResetService.instance = new ResetService();
    }
    return ResetService.instance;
  }

  /**
   * Performs a comprehensive reset of the application state
   */
  async performReset(options: ResetOptions = {}): Promise<ResetResult> {
    const {
      clearSalesData = true,
      clearInventoryAdjustments = true,
      clearPurchaseOrders = true,
      clearReorderingHistory = true,
      clearLocalStorage = false,
      verifyClearing = true
    } = options;

    console.log('🔄 Starting comprehensive application reset...', options);

    const result: ResetResult = {
      success: true,
      operations: {},
      errors: [],
      warnings: []
    };

    // Step 1: Clear Fabric tables (most critical)
    if (clearInventoryAdjustments || clearPurchaseOrders) {
      await this.clearFabricTables(result, clearInventoryAdjustments, clearPurchaseOrders);
    }

    // Step 2: Clear reordering service history
    if (clearReorderingHistory) {
      await this.clearReorderingHistory(result);
    }

    // Step 3: Clear local sales data (handled by parent component)
    if (clearSalesData) {
      result.operations.salesData = true;
      console.log('📊 Sales data clearing will be handled by parent component');
    }

    // Step 4: Clear local storage if requested
    if (clearLocalStorage) {
      await this.clearLocalStorageData(result);
    }

    // Step 5: Verify clearing if requested
    if (verifyClearing && (clearInventoryAdjustments || clearPurchaseOrders)) {
      await this.verifyTableClearing(result, clearInventoryAdjustments, clearPurchaseOrders);
    }

    // Determine overall success
    result.success = result.errors.length === 0;

    console.log('🔄 Reset completed:', result);
    return result;
  }

  /**
   * Clear Fabric tables (InventoryAdjustments and PurchaseOrders)
   */
  private async clearFabricTables(
    result: ResetResult, 
    clearInventoryAdjustments: boolean, 
    clearPurchaseOrders: boolean
  ): Promise<void> {
    try {
      const fabricService = getFabricService();
      const operations: Promise<{ type: string; success: boolean }>[] = [];

      if (clearInventoryAdjustments) {
        operations.push(
          fabricService.clearInventoryAdjustments(true).then(success => ({
            type: 'inventoryAdjustments',
            success
          }))
        );
      }

      if (clearPurchaseOrders) {
        operations.push(
          fabricService.clearPurchaseOrders(true).then(success => ({
            type: 'purchaseOrders',
            success
          }))
        );
      }

      const results = await Promise.all(operations);

      for (const { type, success } of results) {
        if (success) {
          result.operations[type as keyof typeof result.operations] = true;
          console.log(`✅ Successfully cleared ${type}`);
        } else {
          result.errors.push(`Failed to clear ${type}`);
          console.error(`❌ Failed to clear ${type}`);
        }
      }

    } catch (error) {
      const message = `Fabric table clearing failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.errors.push(message);
      console.error('❌ Fabric clearing error:', error);
    }
  }

  /**
   * Clear reordering service history with enhanced error handling
   */
  private async clearReorderingHistory(result: ResetResult): Promise<void> {
    try {
      const reorderingService = getReorderingService();
      
      // Try the enhanced clear method first
      console.log('🧹 Attempting enhanced reordering history clear...');
      const clearResult = await reorderingService.clearHistoryAndData();
      
      if (clearResult.success) {
        result.operations.reorderingHistory = true;
        console.log('✅ Successfully cleared reordering history with enhanced method');
      } else {
        // Fall back to graceful clear if enhanced method fails
        console.log('⚠️ Enhanced clear failed, trying graceful clear...');
        const gracefulResult = await reorderingService.clearHistoryGraceful();
        
        if (gracefulResult.success) {
          result.operations.reorderingHistory = true;
          result.warnings.push(`Reordering history cleared with graceful method: ${gracefulResult.details}`);
          console.log('✅ Successfully cleared reordering history with graceful method');
        } else {
          // Final fallback to local clear only
          console.log('⚠️ Graceful clear failed, using local clear only...');
          reorderingService.clearHistory();
          result.operations.reorderingHistory = true;
          result.warnings.push('Only local reordering history cleared - remote data may remain');
          console.log('⚠️ Only local reordering history cleared');
        }
      }
    } catch (error) {
      const message = `Reordering history clearing failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.errors.push(message);
      console.error('❌ Reordering history clearing error:', error);
    }
  }

  /**
   * Clear local storage data (KV store, etc.)
   */
  private async clearLocalStorageData(result: ResetResult): Promise<void> {
    try {
      // Clear specific keys related to the application
      const keysToRemove = [
        'is-streaming',
        'fabric-config',
        'chat-history',
        'reordering-settings'
      ];

      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }

      result.operations.localStorage = true;
      console.log('✅ Successfully cleared local storage data');
    } catch (error) {
      const message = `Local storage clearing failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.errors.push(message);
      console.error('❌ Local storage clearing error:', error);
    }
  }

  /**
   * Verify that tables were properly cleared
   */
  private async verifyTableClearing(
    result: ResetResult, 
    verifyInventoryAdjustments: boolean, 
    verifyPurchaseOrders: boolean
  ): Promise<void> {
    try {
      const fabricService = getFabricService();
      const verificationQueries: Promise<{ table: string; count: number }>[] = [];

      if (verifyInventoryAdjustments) {
        verificationQueries.push(
          fabricService.executeKQLQuery('InventoryAdjustments | count')
            .then(results => ({
              table: 'InventoryAdjustments',
              count: results[0]?.Count || 0
            }))
        );
      }

      if (verifyPurchaseOrders) {
        verificationQueries.push(
          fabricService.executeKQLQuery('PurchaseOrders | count')
            .then(results => ({
              table: 'PurchaseOrders',
              count: results[0]?.Count || 0
            }))
        );
      }

      const verificationResults = await Promise.all(verificationQueries);

      for (const { table, count } of verificationResults) {
        if (count === 0) {
          console.log(`✅ Verified ${table} is empty`);
        } else {
          const warning = `${table} still contains ${count} records after clearing`;
          result.warnings.push(warning);
          console.warn(`⚠️ ${warning}`);
        }
      }

    } catch (error) {
      const message = `Table verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.warnings.push(message);
      console.warn('⚠️ Verification error:', error);
    }
  }

  /**
   * Quick reset for development/demo purposes
   */
  async quickReset(): Promise<ResetResult> {
    return this.performReset({
      clearSalesData: true,
      clearInventoryAdjustments: true,
      clearPurchaseOrders: true,
      clearReorderingHistory: true,
      clearLocalStorage: false,
      verifyClearing: false
    });
  }

  /**
   * Full reset including local storage
   */
  async fullReset(): Promise<ResetResult> {
    return this.performReset({
      clearSalesData: true,
      clearInventoryAdjustments: true,
      clearPurchaseOrders: true,
      clearReorderingHistory: true,
      clearLocalStorage: true,
      verifyClearing: true
    });
  }

  /**
   * Reset only Fabric tables (for production scenarios)
   */
  async resetFabricOnly(): Promise<ResetResult> {
    return this.performReset({
      clearSalesData: false,
      clearInventoryAdjustments: true,
      clearPurchaseOrders: true,
      clearReorderingHistory: true,
      clearLocalStorage: false,
      verifyClearing: true
    });
  }
}

// Export singleton instance
export const getResetService = () => ResetService.getInstance();


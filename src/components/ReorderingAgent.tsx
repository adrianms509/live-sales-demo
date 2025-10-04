import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Bot, TrendingUp, Package, AlertTriangle, Pause, Play, RefreshCw } from 'lucide-react';
import { Sale, InventoryStatus, ReorderRequest, PurchaseOrder } from '../lib/types';
import { getReorderingService } from '../services/reorderingService';
import { getOrderManagementService } from '../services/orderManagementService';
import { useKV } from '../hooks/useKV';

interface ReorderingAgentProps {
  sales: Sale[];
}

export function ReorderingAgent({ sales }: ReorderingAgentProps) {
  const reorderingService = getReorderingService();
  
  // Use real inventory data from the reordering service
  const [inventoryStatuses, setInventoryStatuses] = useState<InventoryStatus[]>([]);
  const [reorderHistory, setReorderHistory] = useState<ReorderRequest[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useKV<boolean>('agent-paused', false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Refresh inventory data from the reordering service
  const refreshInventoryData = async () => {
    if (isPaused) return;
    
    try {
      setIsProcessing(true);
      
      // Get current inventory statuses and reorder history
      const statuses = reorderingService.getAllInventoryStatuses();
      const history = reorderingService.getReorderHistory();
      
      // Get recent purchase orders
      const orders = await reorderingService.getRecentPurchaseOrders();
      
      setInventoryStatuses(statuses);
      setReorderHistory(history);
      setPurchaseOrders(orders);
      setLastRefresh(new Date());
      
      console.log('🔄 Refreshed inventory data:', {
        inventoryItems: statuses.length,
        reorderHistory: history.length,
        purchaseOrders: orders.length
      });
    } catch (error) {
      console.error('❌ Error refreshing inventory data:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Refresh data when sales change or periodically
  useEffect(() => {
    if (sales.length === 0) return;
    
    // Refresh immediately when new sales arrive
    refreshInventoryData();
  }, [sales.length, isPaused]);

  // Auto-refresh every 5 seconds for more responsive updates
  useEffect(() => {
    if (isPaused) return;
    
    const interval = setInterval(() => {
      refreshInventoryData();
    }, 5000); // Reduced from 10 seconds to 5 seconds for better restocking feedback

    return () => clearInterval(interval);
  }, [isPaused]);

  // Initialize the reordering service
  useEffect(() => {
    if (!isPaused) {
      reorderingService.startMonitoring();
    }
    
    // Initialize order management service inventory data
    const orderManagementService = getOrderManagementService();
    orderManagementService.initializeInventoryData().catch(error => 
      console.warn('⚠️ Failed to initialize inventory master data:', error)
    );
    
    // Initial data load
    refreshInventoryData();
  }, []);

  const togglePause = () => {
    const newPausedState = !isPaused;
    setIsPaused(newPausedState);
    
    if (newPausedState) {
      reorderingService.stopMonitoring();
      console.log('⏸️ Reordering agent paused');
    } else {
      reorderingService.startMonitoring();
      console.log('▶️ Reordering agent resumed');
      // Refresh data when resuming
      refreshInventoryData();
    }
  };

  const criticalItems = inventoryStatuses.filter(item => item.currentStock <= item.minStock * 0.5);
  const lowStockItems = inventoryStatuses.filter(item => 
    item.currentStock <= item.minStock && item.currentStock > item.minStock * 0.5
  );
  const needsReorderItems = inventoryStatuses.filter(item => item.needsReorder);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Bot className={`h-5 w-5 ${
            isPaused ? 'text-muted-foreground' : 
            isProcessing ? 'text-accent animate-pulse' : 'text-primary'
          }`} />
          Reordering Agent
        </CardTitle>
        <div className="flex items-center gap-2">
          {isProcessing && (
            <Badge variant="outline" className="text-accent border-accent">
              Processing...
            </Badge>
          )}
          {isPaused && (
            <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
              Paused
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={togglePause}
            className="flex items-center gap-1"
          >
            {isPaused ? (
              <>
                <Play className="h-4 w-4" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* Inventory Status */}
        <div className="space-y-3">
          <h4 className="font-medium flex items-center gap-2">
            <Package className="h-4 w-4" />
            Inventory Status
          </h4>
          
          {criticalItems.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-destructive flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" />
                Critical Stock ({criticalItems.length} items)
              </div>
              {criticalItems.slice(0, 3).map(item => (
                <div 
                  key={item.productName} 
                  className="space-y-1 transition-all duration-500 animate-in slide-in-from-left-2"
                >
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{item.productName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-destructive font-medium">{item.currentStock}</span>
                      <span className="text-xs text-muted-foreground">/ {item.minStock}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Progress 
                      value={(item.currentStock / item.minStock) * 100} 
                      className="h-2 transition-all duration-300"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Critical Level</span>
                      <span>{Math.round((item.currentStock / item.minStock) * 100)}% of minimum</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {lowStockItems.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-accent flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                Low Stock ({lowStockItems.length} items)
              </div>
              {lowStockItems.slice(0, 2).map(item => (
                <div 
                  key={item.productName} 
                  className="space-y-1 transition-all duration-500 animate-in slide-in-from-left-2"
                >
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{item.productName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-accent font-medium">{item.currentStock}</span>
                      <span className="text-xs text-muted-foreground">/ {item.minStock}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Progress 
                      value={(item.currentStock / item.minStock) * 100} 
                      className="h-2 transition-all duration-300"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Low Stock</span>
                      <span>{Math.round((item.currentStock / item.minStock) * 100)}% of minimum</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Reorder Actions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Recent Reorder Actions</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshInventoryData}
              disabled={isProcessing}
              className="h-8 px-2"
            >
              <RefreshCw className={`h-4 w-4 ${isProcessing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          
          {reorderHistory.length === 0 ? (
            <div className="text-sm text-muted-foreground py-4 text-center">
              No reorders yet. Agent will trigger reorders when stock reaches minimum levels.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {reorderHistory.map((reorder, index) => (
                <div 
                  key={reorder.id} 
                  className={`p-3 rounded-lg border text-sm transition-all duration-300 ${
                    index === 0 ? 'bg-accent/10 border-accent' : 'bg-muted/50'
                  }`}
                >
                  <div className="font-medium mb-1">
                    Reordered {reorder.requestedQuantity} units of {reorder.productName}
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">
                    {reorder.reasoning}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs">
                      {typeof reorder.timestamp === 'string' 
                        ? new Date(reorder.timestamp).toLocaleTimeString('de-DE')
                        : reorder.timestamp.toLocaleTimeString('de-DE')
                      }
                    </span>
                    <Badge 
                      variant={reorder.status === 'completed' ? 'default' : 
                              reorder.status === 'pending' ? 'outline' : 'destructive'} 
                      className="text-xs"
                    >
                      {reorder.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status Summary */}
        <div className="mt-auto pt-4 border-t">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {inventoryStatuses.length} products monitored • 
              {needsReorderItems.length} need reorder • 
              {purchaseOrders.length} recent orders • 
            {/*  Last refresh: {lastRefresh.toLocaleTimeString('de-DE')} */}
            </span>
            <span className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${
                isPaused ? 'bg-orange-500' : 'bg-green-500'
              }`}></div>
              {isPaused ? 'Agent Paused' : 'Agent Active'}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


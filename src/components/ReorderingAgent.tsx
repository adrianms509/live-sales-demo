import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Bot, TrendingUp, Package, AlertTriangle, Pause, Play } from 'lucide-react';
import { Sale, AgentAction, InventoryItem } from '../lib/types';
import { useKV } from '../hooks/useKV';

interface ReorderingAgentProps {
  sales: Sale[];
}

export function ReorderingAgent({ sales }: ReorderingAgentProps) {
  // Generate inventory dynamically from live sales data
  const generateInitialInventory = (): InventoryItem[] => {
    if (sales.length === 0) return [];
    
    const uniqueProducts = Array.from(new Set(sales.map(sale => sale.product)));
    return uniqueProducts.map(product => {
      const productSales = sales.filter(sale => sale.product === product);
      const category = productSales[0]?.category || 'Unknown';
      const totalSold = productSales.reduce((sum, sale) => sum + sale.quantity, 0);
      
      // Estimate initial stock based on sales volume
      const baseStock = Math.max(50, totalSold * 3); // Start with 3x what's been sold
      const threshold = Math.ceil(baseStock * 0.2); // 20% threshold
      
      return {
        product,
        category,
        currentStock: baseStock,
        reorderThreshold: threshold,
        reorderQuantity: baseStock
      };
    });
  };

  const [inventory, setInventory] = useKV<InventoryItem[]>('inventory', generateInitialInventory());
  
  const [actions, setActions] = useKV<AgentAction[]>('agent-actions', []);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useKV<boolean>('agent-paused', false);

  // Update inventory when new products are discovered in sales data
  useEffect(() => {
    if (sales.length === 0) return;
    
    const currentProducts = new Set(inventory.map(item => item.product));
    const salesProducts = new Set(sales.map(sale => sale.product));
    
    // Find new products that aren't in inventory yet
    const newProducts = Array.from(salesProducts).filter(product => !currentProducts.has(product));
    
    if (newProducts.length > 0) {
      console.log('🆕 Adding new products to inventory:', newProducts);
      const newInventoryItems = newProducts.map(product => {
        const productSales = sales.filter(sale => sale.product === product);
        const category = productSales[0]?.category || 'Unknown';
        const totalSold = productSales.reduce((sum, sale) => sum + sale.quantity, 0);
        
        const baseStock = Math.max(50, totalSold * 3);
        const threshold = Math.ceil(baseStock * 0.2);
        
        return {
          product,
          category,
          currentStock: baseStock,
          reorderThreshold: threshold,
          reorderQuantity: baseStock
        };
      });
      
      setInventory(current => [...current, ...newInventoryItems]);
    }
  }, [sales, inventory, setInventory]);

  useEffect(() => {
    if (sales.length === 0 || !inventory || isPaused) return;

    const latestSale = sales[0];
    
    // Update inventory based on sale
    setInventory(currentInventory => 
      (currentInventory || []).map(item => 
        item.product === latestSale.product 
          ? { ...item, currentStock: Math.max(0, item.currentStock - latestSale.quantity) }
          : item
      )
    );

    // Check if reorder is needed
    const updatedItem = inventory.find(item => item.product === latestSale.product);
    if (updatedItem && (updatedItem.currentStock - latestSale.quantity) <= updatedItem.reorderThreshold) {
      triggerReorderDecision(latestSale, updatedItem.currentStock - latestSale.quantity);
    }
  }, [sales, inventory, setInventory, isPaused]);

  const triggerReorderDecision = async (sale: Sale, newStock: number) => {
    setIsProcessing(true);
    
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const inventoryItem = inventory?.find(item => item.product === sale.product);
    if (!inventoryItem) return;

    const salesVelocity = sales
      .filter(s => s.product === sale.product)
      .reduce((sum, s) => sum + s.quantity, 0);

    const urgency = newStock <= 5 ? 'CRITICAL' : newStock <= inventoryItem.reorderThreshold * 0.5 ? 'HIGH' : 'MEDIUM';
    
    const action: AgentAction = {
      id: Date.now().toString(),
      timestamp: new Date(),
      type: 'reorder',
      product: sale.product,
      message: `Reordering ${inventoryItem.reorderQuantity} units of ${sale.product}`,
      reasoning: `Stock level (${newStock}) below threshold (${inventoryItem.reorderThreshold}). Recent sales velocity: ${salesVelocity} units. Urgency: ${urgency}`,
      confidence: Math.min(95, 70 + (inventoryItem.reorderThreshold - newStock) * 5)
    };

    setActions(currentActions => [action, ...(currentActions || []).slice(0, 9)]);
    
    // Update inventory with reorder
    setInventory(currentInventory => 
      (currentInventory || []).map(item => 
        item.product === sale.product 
          ? { ...item, currentStock: item.currentStock + inventoryItem.reorderQuantity, lastReordered: new Date() }
          : item
      )
    );

    setIsProcessing(false);
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
    if (isPaused) {
      // Log agent resume action
      const resumeAction: AgentAction = {
        id: Date.now().toString(),
        timestamp: new Date(),
        type: 'alert',
        message: 'Reordering agent resumed',
        reasoning: 'Agent monitoring has been re-enabled by user',
        confidence: 100
      };
      setActions(currentActions => [resumeAction, ...(currentActions || []).slice(0, 9)]);
    }
  };

  const criticalItems = (inventory || []).filter(item => item.currentStock <= item.reorderThreshold * 0.5);
  const lowStockItems = (inventory || []).filter(item => 
    item.currentStock <= item.reorderThreshold && item.currentStock > item.reorderThreshold * 0.5
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Bot className={`h-5 w-5 ${
            isPaused ? 'text-muted-foreground' : 
            isProcessing ? 'text-accent animate-pulse' : 'text-primary'
          }`} />
          Autonomous Reordering Agent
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
                <div key={item.product} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{item.product}</span>
                    <span className="text-destructive font-medium">{item.currentStock}</span>
                  </div>
                  <Progress 
                    value={(item.currentStock / item.reorderThreshold) * 100} 
                    className="h-2"
                  />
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
                <div key={item.product} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{item.product}</span>
                    <span className="text-accent font-medium">{item.currentStock}</span>
                  </div>
                  <Progress 
                    value={(item.currentStock / item.reorderThreshold) * 100} 
                    className="h-2"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Actions */}
        <div className="space-y-3">
          <h4 className="font-medium">Recent Agent Actions</h4>
          {(actions || []).length === 0 ? (
            <div className="text-sm text-muted-foreground py-4 text-center">
              No actions yet. Agent will activate when inventory thresholds are reached.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {(actions || []).map((action, index) => (
                <div 
                  key={action.id} 
                  className={`p-3 rounded-lg border text-sm transition-all duration-300 ${
                    index === 0 ? 'bg-accent/10 border-accent' : 'bg-muted/50'
                  }`}
                >
                  <div className="font-medium mb-1">{action.message}</div>
                  <div className="text-xs text-muted-foreground mb-2">
                    {action.reasoning}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs">
                      {typeof action.timestamp === 'string' 
                        ? new Date(action.timestamp).toLocaleTimeString('de-DE')
                        : action.timestamp.toLocaleTimeString('de-DE')
                      }
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {action.confidence}% confident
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
            <span>Analysis based on {sales.length} sales records</span>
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

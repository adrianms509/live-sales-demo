import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Bot, TrendingUp, Package, AlertTriangle, Pause, Play } from 'lucide-react';
import { Sale, AgentAction, HORNBACH_PRODUCTS } from '@/lib/types';
import { useKV } from '@/hooks/useKV';
import { formatTime } from '@/lib/utils';

interface ReorderingAgentProps {
  sales: Sale[];
}

export function ReorderingAgent({ sales }: ReorderingAgentProps) {
  const [inventory, setInventory] = useKV('inventory', 
    HORNBACH_PRODUCTS.map(p => ({
      product: p.name,
      category: p.category,
      currentStock: p.stock,
      reorderThreshold: p.threshold,
      reorderQuantity: Math.ceil(p.threshold * 2.5)
    }))
  );
  
  const [actions, setActions] = useKV<AgentAction[]>('agent-actions', []);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (sales.length === 0 || isPaused) return;

    const latestSale = sales[0];
    
    // Update inventory based on sale
    setInventory(currentInventory => 
      currentInventory.map(item => 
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
    if (isPaused) return;
    
    setIsProcessing(true);
    
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const inventoryItem = inventory.find(item => item.product === sale.product);
    if (!inventoryItem) return;

    const salesVelocity = sales
      .filter(s => s.product === sale.product)
      .reduce((sum, s) => sum + s.quantity, 0);

    const urgency = newStock <= 5 ? 'CRITICAL' : newStock <= inventoryItem.reorderThreshold * 0.5 ? 'HIGH' : 'MEDIUM';
    
    const action: AgentAction = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      type: 'reorder',
      product: sale.product,
      message: `Reordering ${inventoryItem.reorderQuantity} units of ${sale.product}`,
      reasoning: `Stock level (${newStock}) below threshold (${inventoryItem.reorderThreshold}). Recent sales velocity: ${salesVelocity} units. Urgency: ${urgency}`,
      confidence: Math.min(95, 70 + (inventoryItem.reorderThreshold - newStock) * 5)
    };

    setActions(currentActions => [action, ...currentActions.slice(0, 9)]);
    
    // Update inventory with reorder
    setInventory(currentInventory => 
      currentInventory.map(item => 
        item.product === sale.product 
          ? { ...item, currentStock: item.currentStock + inventoryItem.reorderQuantity, lastReordered: new Date().toISOString() }
          : item
      )
    );

    setIsProcessing(false);
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  const criticalItems = inventory.filter(item => item.currentStock <= item.reorderThreshold * 0.5);
  const lowStockItems = inventory.filter(item => 
    item.currentStock <= item.reorderThreshold && item.currentStock > item.reorderThreshold * 0.5
  );

  return (
    <Card className="h-full min-h-[500px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Bot className={`h-5 w-5 ${isProcessing ? 'text-accent animate-pulse' : 'text-primary'}`} />
          Autonomous Reordering Agent
        </CardTitle>
        <div className="flex items-center gap-2">
          {isPaused && (
            <Badge variant="outline" className="text-muted-foreground border-muted-foreground">
              Paused
            </Badge>
          )}
          {isProcessing && (
            <Badge variant="outline" className="text-accent border-accent">
              Processing...
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={togglePause}
            className="flex items-center gap-2"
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
      <CardContent className="space-y-6">
        
        {/* Agent Summary */}
        <div className="p-4 bg-muted/30 rounded-lg border">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="font-medium text-muted-foreground">Active Alerts</div>
              <div className="text-2xl font-bold text-destructive">{criticalItems.length + lowStockItems.length}</div>
            </div>
            <div>
              <div className="font-medium text-muted-foreground">Total Actions</div>
              <div className="text-2xl font-bold text-primary">{actions?.length || 0}</div>
            </div>
          </div>
          {isPaused && (
            <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
              ⚠️ Agent is paused. No new reordering decisions will be made until resumed.
            </div>
          )}
        </div>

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
          {actions.length === 0 ? (
            <div className="text-sm text-muted-foreground py-4 text-center">
              No actions yet. Agent will activate when inventory thresholds are reached.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {actions.map((action, index) => (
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
                      {formatTime(action.timestamp)}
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
      </CardContent>
    </Card>
  );
}
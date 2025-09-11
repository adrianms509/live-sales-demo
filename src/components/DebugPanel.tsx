import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getFabricService } from '../lib/fabric';

interface InventoryStats {
  queueLength: number;
  processedCount: number;
  hasFlushTimer: boolean;
  recentProcessed: string[];
}

export function DebugPanel() {
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const refreshStats = () => {
    try {
      const fabricService = getFabricService();
      const currentStats = fabricService.getInventoryAdjustmentStats();
      setStats(currentStats);
      console.log('🔍 Debug stats refreshed:', currentStats);
    } catch (error) {
      console.error('❌ Error getting debug stats:', error);
    }
  };

  useEffect(() => {
    if (isVisible) {
      refreshStats();
      const interval = setInterval(refreshStats, 2000); // Refresh every 2 seconds
      return () => clearInterval(interval);
    }
  }, [isVisible]);

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setIsVisible(true)}
          className="bg-slate-100 hover:bg-slate-200"
        >
          🔍 Debug
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80">
      <Card className="bg-slate-50 border-slate-300">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Inventory Debug</CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsVisible(false)}
              className="h-6 w-6 p-0"
            >
              ✕
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {stats ? (
            <>
              <div className="flex justify-between items-center">
                <span>Queue Length:</span>
                <Badge variant={stats.queueLength > 0 ? "destructive" : "secondary"}>
                  {stats.queueLength}
                </Badge>
              </div>
              
              <div className="flex justify-between items-center">
                <span>Processed Count:</span>
                <Badge variant="outline">{stats.processedCount}</Badge>
              </div>
              
              <div className="flex justify-between items-center">
                <span>Flush Timer:</span>
                <Badge variant={stats.hasFlushTimer ? "default" : "secondary"}>
                  {stats.hasFlushTimer ? "Active" : "Inactive"}
                </Badge>
              </div>
              
              {stats.recentProcessed.length > 0 && (
                <div>
                  <div className="font-medium mb-1">Recent IDs:</div>
                  <div className="space-y-1 max-h-20 overflow-y-auto">
                    {stats.recentProcessed.map((id, idx) => (
                      <div key={idx} className="text-xs text-slate-600 truncate">
                        {id}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={refreshStats}
                  className="flex-1 h-7 text-xs"
                >
                  🔄 Refresh
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    getFabricService().clearInventoryAdjustments();
                    refreshStats();
                  }}
                  className="flex-1 h-7 text-xs"
                >
                  🧹 Clear
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center text-slate-500">Loading...</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

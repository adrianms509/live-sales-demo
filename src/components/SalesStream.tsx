import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Database, Play, Pause, RotateCcw, Cloud, TestTube } from 'lucide-react';
import { Sale, generateRandomSale } from '@/lib/types';
import { formatTime } from '@/lib/utils';
import { getFabricService } from '@/lib/fabric';
import { useKV } from '@github/spark/hooks';
import { toast } from 'sonner';

interface SalesStreamProps {
  onNewSale: (sale: Sale) => void;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
  recentSales: Sale[]; // Pass recent sales from parent
}

export function SalesStream({ onNewSale, isRunning, onToggle, onReset, recentSales }: SalesStreamProps) {
  const [dataSource, setDataSource] = useKV<'simulated' | 'fabric'>('sales-data-source', 'simulated');
  const [fabricConfig] = useKV('fabric-config', { isEnabled: false });
  const fabricService = getFabricService(fabricConfig);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(async () => {
      try {
        if (dataSource === 'fabric' && fabricConfig.isEnabled) {
          // Try to get live sales from Fabric
          const liveSales = await fabricService.streamLiveSales();
          if (liveSales.length > 0) {
            // Get the most recent sale that isn't already in our data
            const latestSale = liveSales[0];
            if (!recentSales.some(sale => sale.id === latestSale.id)) {
              onNewSale(latestSale);
            }
          } else {
            // Fallback to simulation if no Fabric data
            const newSale = generateRandomSale();
            onNewSale(newSale);
          }
        } else {
          // Use simulated data
          const newSale = generateRandomSale();
          onNewSale(newSale);
        }
      } catch (error) {
        console.warn('Sales stream error, falling back to simulation:', error);
        const newSale = generateRandomSale();
        onNewSale(newSale);
      }
    }, 2000); // Fixed 2 second interval

    return () => clearInterval(interval);
  }, [isRunning, onNewSale, dataSource, fabricConfig, recentSales]);

  const handleDataSourceChange = (newSource: 'simulated' | 'fabric') => {
    setDataSource(newSource);
    toast.success(`Switched to ${newSource === 'fabric' ? 'Fabric' : 'simulated'} data source`);
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          {dataSource === 'fabric' ? (
            <Cloud className="h-5 w-5 text-primary" />
          ) : (
            <TestTube className="h-5 w-5 text-primary" />
          )}
          Live Sales Stream
          <Badge variant={dataSource === 'fabric' ? 'default' : 'secondary'}>
            {dataSource === 'fabric' ? 'Fabric' : 'Simulated'}
          </Badge>
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onToggle}
            className="flex items-center gap-1"
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isRunning ? 'Pause' : 'Start'}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onReset}
            className="flex items-center gap-1"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Data Source Selection */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Data Source:</span>
          <Select value={dataSource} onValueChange={handleDataSourceChange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="simulated">
                <div className="flex items-center gap-2">
                  <TestTube className="h-4 w-4" />
                  Simulated
                </div>
              </SelectItem>
              <SelectItem value="fabric">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4" />
                  Fabric
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Sales List */}
        <div className="max-h-80 overflow-y-auto">
          {recentSales.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {isRunning ? 'Waiting for sales...' : 'Click Start to begin streaming sales data'}
            </div>
          ) : (
            <div className="space-y-2">
              {recentSales.slice(0, 20).map((sale, index) => (
                <div 
                  key={sale.id} 
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-300 ${
                    index === 0 ? 'bg-accent/10 border-accent animate-pulse' : 'bg-card'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">{sale.product}</span>
                      <Badge variant="secondary" className="text-xs">
                        {sale.category}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {sale.store} • {formatTime(sale.timestamp)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">
                      €{sale.total.toFixed(2)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {sale.quantity}x €{sale.price.toFixed(2)}
                    </div>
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
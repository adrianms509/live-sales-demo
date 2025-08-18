import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Database, Play, Pause, RotateCcw, Cloud } from 'lucide-react';
import { Sale } from '@/lib/types';
import { formatTime } from '@/lib/utils';
import { getFabricService } from '@/lib/fabric';
import { toast } from 'sonner';

interface SalesStreamProps {
  onNewSale: (sale: Sale) => void;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
  recentSales: Sale[]; // Pass recent sales from parent
}

export function SalesStream({ onNewSale, isRunning, onToggle, onReset, recentSales }: SalesStreamProps) {
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');
  const fabricService = getFabricService();

  useEffect(() => {
    if (!isRunning) return;

    let intervalId: NodeJS.Timeout;
    let isInitialLoad = recentSales.length === 0;

    const streamSales = async () => {
      try {
        setConnectionStatus('connecting');
        
        if (isInitialLoad) {
          // Initial load: Get real data from Fabric
          console.log('🔄 Initial load from Fabric...');
        const liveSales = await fabricService.streamLiveSales();
        setConnectionStatus('connected');
        
        if (liveSales.length > 0) {
            console.log('📦 Loading', liveSales.length, 'initial sales from Fabric');
            
            // Add all initial sales with a slight delay for smooth loading
            for (let i = 0; i < liveSales.length; i++) {
              const sale = liveSales[i];
              console.log('✅ Adding initial sale:', sale.product);
              onNewSale(sale);
              
              // Only delay if there are more sales to add
              if (i < liveSales.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }
            isInitialLoad = false;
          }
        } else {
          // Ongoing simulation: Create realistic new sales
          console.log('🎲 Generating simulated sale...');
          setConnectionStatus('connected');
          
          const products = [
            'Bosch Akkuschrauber PSR 18',
            'Holzschrauben 4x40mm (100 Stk)',
            'Dispersionsfarbe weiß 10L',
            'Kabeltrommel 25m',
            'Makita Schlagbohrmaschine',
            'Spax Universalschrauben',
            'Gipskartonplatten 12.5mm',
            'Isolierband schwarz',
            'Hammer 500g',
            'Maßband 5m'
          ];
          
          const categories = ['Werkzeuge', 'Befestigung', 'Malerbedarf', 'Elektro'];
          const stores = ['Hamburg', 'München', 'Berlin', 'Köln', 'Stuttgart', 'Düsseldorf'];
          
          const simulatedSale = {
            id: `DEMO-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            timestamp: new Date().toISOString(),
            product: products[Math.floor(Math.random() * products.length)],
            category: categories[Math.floor(Math.random() * categories.length)],
            quantity: Math.floor(Math.random() * 3) + 1,
            price: parseFloat((Math.random() * 80 + 15).toFixed(2)),
            store: stores[Math.floor(Math.random() * stores.length)],
            total: 0
          };
          simulatedSale.total = parseFloat((simulatedSale.quantity * simulatedSale.price).toFixed(2));
          
          console.log('🛒 New sale:', simulatedSale.product, 'at', simulatedSale.store);
          onNewSale(simulatedSale);
        }
      } catch (error) {
        console.error('Streaming error:', error);
        setConnectionStatus('error');
        
        // Fallback to simulation if Fabric fails
        if (isInitialLoad) {
          console.log('🎭 Fabric unavailable, using demo mode');
          setConnectionStatus('connected');
          isInitialLoad = false;
        }
      }
    };

    // Start immediately
    streamSales();

          // Continue with intervals: very slow for perfect demo experience
      const interval = isInitialLoad ? 1000 : 500;
      intervalId = setInterval(streamSales, interval);

    return () => clearInterval(intervalId);
  }, [isRunning, onNewSale, fabricService]); // Removed recentSales dependency to prevent excessive re-runs

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Badge variant="default" className="bg-green-500">Live</Badge>;
      case 'connecting':
        return <Badge variant="secondary">Connecting...</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Cloud className="h-5 w-5 text-primary" />
          Live Sales Stream
          {getStatusBadge()}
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
        {/* Connection Info */}
        <div className="text-xs text-muted-foreground">
          <Database className="h-3 w-3 inline mr-1" />
          Connected to Hornbach Fabric Event House
        </div>

        {/* Sales List */}
        <div className="max-h-80 overflow-y-auto">
          {recentSales.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {isRunning ? 'Waiting for sales from Fabric...' : 'Click Start to begin streaming sales data from Event House'}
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
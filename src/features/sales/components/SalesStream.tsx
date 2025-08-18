/**
 * Sales Stream Component
 * Handles real-time sales data streaming and display
 */

import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Database, Play, Pause, RotateCcw, Cloud } from 'lucide-react';
import { SalesStreamProps } from '../../../types';
import { TIMING, UI } from '../../../constants';
import { formatTime, formatCurrency } from '../../../utils';
import { FabricService } from '../../../services/fabricService';
import { SalesSimulationService } from '../../../services/salesSimulationService';
import { toast } from 'sonner';

export function SalesStream({ onNewSale, isRunning, onToggle, onReset, recentSales }: SalesStreamProps) {
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');
  
  // Services
  const fabricService = new FabricService(
    { endpoint: '', database: '', isEnabled: true }, 
    'http://localhost:3001'
  );
  const simulationService = new SalesSimulationService();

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
          try {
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
                  await new Promise(resolve => setTimeout(resolve, TIMING.INITIAL_LOAD_DELAY));
                }
              }
              isInitialLoad = false;
            }
          } catch (fabricError) {
            console.log('🎭 Fabric unavailable, using demo mode');
            setConnectionStatus('connected');
            isInitialLoad = false;
          }
        } else {
          // Ongoing simulation: Create realistic new sales
          console.log('🎲 Generating simulated sale...');
          setConnectionStatus('connected');
          
          const simulatedSale = simulationService.generateSale();
          console.log('🛒 New sale:', simulatedSale.product, 'at', simulatedSale.store);
          onNewSale(simulatedSale);
        }
      } catch (error) {
        console.error('Streaming error:', error);
        setConnectionStatus('error');
        
        // Fallback to simulation if everything fails
        if (isInitialLoad) {
          console.log('🎭 All systems unavailable, using demo mode');
          setConnectionStatus('connected');
          isInitialLoad = false;
        }
      }
    };

    // Start immediately
    streamSales();

    // Continue with intervals
    intervalId = setInterval(streamSales, TIMING.SALES_STREAM_INTERVAL);

    return () => clearInterval(intervalId);
  }, [isRunning, onNewSale]);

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
    <Card className="h-full min-h-[500px]">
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
      <CardContent className="space-y-6">
        {/* Connection Info */}
        <div className="text-xs text-muted-foreground">
          <Database className="h-3 w-3 inline mr-1" />
          Connected to Hornbach Event House
        </div>

        {/* Sales Summary */}
        <div className="p-4 bg-muted/30 rounded-lg border">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="font-medium text-muted-foreground">Total Sales</div>
              <div className="text-2xl font-bold">{recentSales.length}</div>
            </div>
            <div>
              <div className="font-medium text-muted-foreground">Revenue</div>
              <div className="text-2xl font-bold text-green-600">
                €{recentSales.reduce((sum, sale) => sum + sale.total, 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        {/* Sales List */}
        <div className="max-h-96 overflow-y-auto">
          {recentSales.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {isRunning ? 'Waiting for sales from Fabric...' : 'Click Start to begin streaming sales data from Event House'}
            </div>
          ) : (
            <div className="space-y-2">
              {recentSales.slice(0, UI.MAX_VISIBLE_SALES).map((sale, index) => (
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
                      {formatCurrency(sale.total)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {sale.quantity}x {formatCurrency(sale.price)}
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


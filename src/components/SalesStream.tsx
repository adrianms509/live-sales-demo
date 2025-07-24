import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Database, Play, Pause, RotateCcw } from '@phosphor-icons/react';
import { Sale, generateRandomSale } from '@/lib/types';
import { formatTime } from '@/lib/utils';

interface SalesStreamProps {
  onNewSale: (sale: Sale) => void;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
}

export function SalesStream({ onNewSale, isRunning, onToggle, onReset }: SalesStreamProps) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [speed, setSpeed] = useState(2000); // ms between sales

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      const newSale = generateRandomSale();
      setSales(prev => [newSale, ...prev.slice(0, 19)]); // Keep last 20 sales
      onNewSale(newSale);
    }, speed);

    return () => clearInterval(interval);
  }, [isRunning, speed, onNewSale]);

  const handleReset = () => {
    setSales([]);
    onReset();
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          Live Sales Stream
        </CardTitle>
        <div className="flex items-center gap-2">
          <select 
            value={speed} 
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="text-sm border rounded px-2 py-1"
          >
            <option value={500}>Fast (0.5s)</option>
            <option value={1000}>Normal (1s)</option>
            <option value={2000}>Slow (2s)</option>
          </select>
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
            onClick={handleReset}
            className="flex items-center gap-1"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-96 overflow-y-auto">
          {sales.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {isRunning ? 'Waiting for sales...' : 'Click Start to begin streaming sales data'}
            </div>
          ) : (
            <div className="space-y-2 p-4">
              {sales.map((sale, index) => (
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
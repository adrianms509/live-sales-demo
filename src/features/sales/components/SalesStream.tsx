/**
 * Sales Stream Component
 * Handles real-time sales data streaming and display
 */

import { useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Database, Cloud } from 'lucide-react';
import { SalesStreamProps } from '../../../types';
import { useFabricStream } from '../hooks/useFabricStream';
import { getFabricService } from '../../../lib/fabric';
import { StreamStatusBadge } from './StreamStatusBadge';
import { StreamControls } from './StreamControls';
import { SalesSummary } from './SalesSummary';
import { SalesList } from './SalesList';

export function SalesStream({ onNewSale, isRunning, onToggle, onReset, recentSales }: SalesStreamProps) {
  const handleStreamComplete = useCallback(() => {
    onToggle(); // Stop the stream
  }, [onToggle]);

  const handleReset = useCallback(async () => {
    console.log('🔄 Reset button clicked');
    try {
      // Clear server-side adjustments before local reset
      const ok = await getFabricService().clearInventoryAdjustments();
      if (!ok) {
        console.warn('⚠️ Failed to clear InventoryAdjustments, but continuing with reset');
      } else {
        console.log('✅ Successfully cleared InventoryAdjustments');
      }
    } catch (error) {
      console.error('❌ Error during clear:', error);
    }
    onReset();
  }, [onReset]);

  const { status } = useFabricStream({
    isRunning,
    hasExistingData: recentSales.length > 0,
    onNewSale,
    onStreamComplete: handleStreamComplete
  });



  return (
    <Card className="h-full min-h-[500px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Cloud className="h-5 w-5 text-primary" />
          Live Sales Stream
          <StreamStatusBadge status={status} />
        </CardTitle>
        <StreamControls 
          isRunning={isRunning} 
          onToggle={onToggle} 
          onReset={handleReset} 
        />
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Sales Summary */}
        <SalesSummary sales={recentSales} />

        {/* Sales List */}
        <div className="max-h-96 overflow-y-auto">
          <SalesList 
            sales={recentSales} 
            isRunning={isRunning} 
            status={status} 
          />
        </div>
      </CardContent>
    </Card>
  );
}


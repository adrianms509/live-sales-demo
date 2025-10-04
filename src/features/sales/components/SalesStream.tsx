/**
 * Sales Stream Component
 * Handles real-time sales data streaming and display
 */

import { useCallback, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Database, Cloud } from 'lucide-react';
import { SalesStreamProps } from '../../../types';
import { useFabricStream } from '../hooks/useFabricStream';
import { getResetService } from '../../../services/resetService';
import { StreamStatusBadge } from './StreamStatusBadge';
import { StreamControls } from './StreamControls';
import { SalesSummary } from './SalesSummary';
import { SalesList } from './SalesList';

export function SalesStream({ onNewSale, isRunning, onToggle, onReset, recentSales }: SalesStreamProps) {
  const [isResetting, setIsResetting] = useState(false);
  const [resetStatus, setResetStatus] = useState<string>('');

  const handleStreamComplete = useCallback(() => {
    onToggle(); // Stop the stream
  }, [onToggle]);

  const handleReset = useCallback(async () => {
    console.log('🔄 Reset button clicked');
    setIsResetting(true);
    setResetStatus('Initializing reset...');
    
    try {
      const resetService = getResetService();
      
      setResetStatus('Clearing Fabric tables...');
      const resetResult = await resetService.quickReset();
      
      if (resetResult.success) {
        console.log('✅ Reset completed successfully:', resetResult);
        setResetStatus('Reset completed successfully');
        
        // Call the parent's reset handler to clear local sales data
        onReset();
        
        // Show success status briefly
        setTimeout(() => {
          setResetStatus('');
        }, 2000);
      } else {
        console.warn('⚠️ Reset completed with warnings:', resetResult);
        setResetStatus(`Reset completed with ${resetResult.errors.length} errors`);
        
        // Still call parent reset to clear local data
        onReset();
        
        // Show warning status longer
        setTimeout(() => {
          setResetStatus('');
        }, 5000);
      }
      
    } catch (error) {
      console.error('❌ Error during reset:', error);
      setResetStatus('Reset failed - check console for details');
      
      // Still attempt local reset
      onReset();
      
      setTimeout(() => {
        setResetStatus('');
      }, 5000);
    } finally {
      setIsResetting(false);
    }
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
          isResetting={isResetting}
          resetStatus={resetStatus}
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


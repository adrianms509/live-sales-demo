/**
 * Stream Controls Component
 */

import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, Loader2 } from 'lucide-react';

interface StreamControlsProps {
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
  isResetting?: boolean;
  resetStatus?: string;
}

export function StreamControls({ isRunning, onToggle, onReset, isResetting = false, resetStatus = '' }: StreamControlsProps) {
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onToggle}
          disabled={isResetting}
          className="flex items-center gap-1"
        >
          {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isRunning ? 'Pause' : 'Start'}
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onReset}
          disabled={isResetting}
          className="flex items-center gap-1"
        >
          {isResetting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          {isResetting ? 'Resetting...' : 'Reset'}
        </Button>
      </div>
      {resetStatus && (
        <div className="text-xs text-muted-foreground max-w-48 text-right">
          {resetStatus}
        </div>
      )}
    </div>
  );
}

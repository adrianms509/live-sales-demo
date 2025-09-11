/**
 * Stream Controls Component
 */

import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface StreamControlsProps {
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
}

export function StreamControls({ isRunning, onToggle, onReset }: StreamControlsProps) {
  return (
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
  );
}

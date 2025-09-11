/**
 * Sales List Component with Real-time Animations
 */

import { Badge } from '@/components/ui/badge';
import { Sale } from '../../../types';
import { UI } from '../../../constants';
import { formatTime, formatCurrency } from '../../../utils';
import { StreamStatus } from '../hooks/useFabricStream';
import { useState, useEffect, useRef } from 'react';

interface SalesListProps {
  sales: Sale[];
  isRunning: boolean;
  status: StreamStatus;
}

function EmptyState({ isRunning, status }: { isRunning: boolean; status: StreamStatus }) {
  return null;
}

function SaleItem({ 
  sale, 
  animationDelay = 0 
}: { 
  sale: Sale; 
  animationDelay?: number;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    // Stagger the appearance of each item
    const timer = setTimeout(() => {
      setIsVisible(true);
      setHasAnimated(true);
    }, animationDelay);

    return () => clearTimeout(timer);
  }, [animationDelay]);

  return (
    <div 
      className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-500 transform ${
        isVisible 
          ? 'opacity-100 translate-x-0' 
          : 'opacity-0 translate-x-4'
      } bg-card hover:bg-accent/5`}
      style={{
        transitionDelay: `${animationDelay}ms`
      }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-sm truncate">{sale.product}</span>
          <Badge 
            variant="secondary" 
            className={`text-xs transition-all duration-300`}
          >
            {sale.category}
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground">
          {sale.store} • {formatTime(sale.timestamp)}
        </div>
      </div>
      <div className="text-right">
        <div className={`font-semibold transition-all duration-300`}>
          {formatCurrency(sale.total)}
        </div>
        <div className="text-xs text-muted-foreground">
          {sale.quantity}x {formatCurrency(sale.price)}
        </div>
      </div>
    </div>
  );
}

export function SalesList({ sales, isRunning, status }: SalesListProps) {
  const [visibleSales, setVisibleSales] = useState<Sale[]>([]);
  const [lastSalesLength, setLastSalesLength] = useState(0);
  const animationTimeoutRefs = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dequeueTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingQueue, setPendingQueue] = useState<Sale[]>([]);
  const isProcessingRef = useRef(false);
  const initialStaggerScheduledRef = useRef(false);

  // Animation timing constants
  const STAGGER_DELAY = 150; // ms between each item appearance
  const NEW_ITEM_HIGHLIGHT_DURATION = 3000; // ms to highlight new items

  useEffect(() => {

    if (sales.length === 0) {
      // Full reset when stream is cleared/reset
      animationTimeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      animationTimeoutRefs.current = [];
      if (dequeueTimeoutRef.current) {
        clearTimeout(dequeueTimeoutRef.current);
        dequeueTimeoutRef.current = null;
      }
      isProcessingRef.current = false;
      initialStaggerScheduledRef.current = false;
      setPendingQueue([]);
      setVisibleSales([]);
      setLastSalesLength(0);
      return;
    }

    const salesToShow = sales.filter(Boolean).slice(0, UI.MAX_VISIBLE_SALES);
    
    // If this is the first load or we have new sales
    if (sales.length > lastSalesLength) {
      const newSalesCount = sales.length - lastSalesLength;
      
      if (lastSalesLength === 0) {
        // Initial load: stagger all items
        if (!initialStaggerScheduledRef.current) {
          initialStaggerScheduledRef.current = true;
          setVisibleSales([]);
          salesToShow.forEach((sale, index) => {
            const timeout = setTimeout(() => {
              setVisibleSales(prev => [sale, ...prev]);
            }, index * STAGGER_DELAY);

            animationTimeoutRefs.current.push(timeout);
          });
        }
      } else {
        // New sales after preload: buffer and enqueue for staggered reveal
        const currentIds = new Set(visibleSales.filter(Boolean).map(s => `${s.id}-${s.timestamp}`));
        const fresh = sales
          .slice(0, newSalesCount)
          .filter(Boolean)
          .filter(s => !currentIds.has(`${s.id}-${s.timestamp}`));
        if (fresh.length > 0) {
          setPendingQueue(prev => [...prev, ...fresh]);
        }
      }
    } else {
      // No new sales; avoid resetting visible list to keep stagger intact
      if (visibleSales.length === 0 && salesToShow.length > 0 && !initialStaggerScheduledRef.current) {
        // If nothing visible yet (e.g., right after restart), schedule initial stagger again
        initialStaggerScheduledRef.current = true;
        salesToShow.forEach((sale, index) => {
          const timeout = setTimeout(() => {
            setVisibleSales(prev => [sale, ...prev]);
          }, index * STAGGER_DELAY);
          animationTimeoutRefs.current.push(timeout);
        });
      }
    }

    setLastSalesLength(sales.length);
  }, [sales, lastSalesLength]);

  // Dequeue processor: shows pending items one-by-one with stagger
  useEffect(() => {
    if (isProcessingRef.current) return;
    if (pendingQueue.length === 0) return;

    isProcessingRef.current = true;

    const processNext = () => {
      if (pendingQueue.length === 0) {
        isProcessingRef.current = false;
        dequeueTimeoutRef.current = null;
        return;
      }

      setPendingQueue(prev => {
        const [next, ...rest] = prev;
        // Prepend newest to the top; enforce max visible cap
        setVisibleSales(current => {
          const updated = [next, ...current];
          return updated.slice(0, UI.MAX_VISIBLE_SALES);
        });
        return rest;
      });

      dequeueTimeoutRef.current = setTimeout(processNext, STAGGER_DELAY);
    };

    processNext();

    return () => {
      if (dequeueTimeoutRef.current) {
        clearTimeout(dequeueTimeoutRef.current);
      }
      isProcessingRef.current = false;
    };
  }, [pendingQueue]);

  useEffect(() => {
    // Cleanup timeouts on unmount
    return () => {
      animationTimeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      if (dequeueTimeoutRef.current) {
        clearTimeout(dequeueTimeoutRef.current);
      }
      initialStaggerScheduledRef.current = false;
    };
  }, []);

  if (sales.length === 0) {
    return <EmptyState isRunning={isRunning} status={status} />;
  }

  return (
    <div className="space-y-2">
      {visibleSales.map((sale, index) => {
        if (!sale) return null;
        const animationDelay = lastSalesLength === 0 ? index * STAGGER_DELAY : 0;
        
        return (
          <SaleItem 
            key={`${sale.id}-${sale.timestamp}`}
            sale={sale} 
            animationDelay={animationDelay}
          />
        );
      })}
    </div>
  );
}

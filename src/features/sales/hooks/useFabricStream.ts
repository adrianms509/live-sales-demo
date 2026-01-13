
/**
 * Custom hook for managing Fabric data streaming
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Sale } from '../../../types';
import { getFabricService } from '../../../lib/fabric';
import { getReorderingService } from '../../../services/reorderingService';
import { TIMING } from '../../../constants';
import { toast } from 'sonner';

export type StreamStatus = 'idle' | 'connecting' | 'connected' | 'completed' | 'error';

// Tolerate more empties before slowing down
const MAX_EMPTY_RESPONSES = 6;

interface UseFabricStreamOptions {
  isRunning: boolean;
  hasExistingData: boolean;
  onNewSale: (sale: Sale) => void;
  onStreamComplete: () => void;
}

interface UseFabricStreamReturn {
  status: StreamStatus;
  emptyResponseCount: number;
  isInitialLoad: boolean;
  loadingProgress: {
    current: number;
    total: number;
    isLoading: boolean;
  };
}

export function useFabricStream({
  isRunning,
  hasExistingData,
  onNewSale,
  onStreamComplete
}: UseFabricStreamOptions): UseFabricStreamReturn {
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [emptyResponseCount, setEmptyResponseCount] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState({
    current: 0,
    total: 0,
    isLoading: false
  });

  const fabricService = getFabricService();

  // ---- Poll loop management (no setInterval; self-scheduling setTimeout) ----
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inFlightRef = useRef(false);
  const isRunningRef = useRef<boolean>(false);

  // ---- Stream state ----
  const emptyCountRef = useRef(0);
  // Track processed sale IDs for idempotency (avoid duplicate UI additions and adjustments)
  const processedSaleIdsRef = useRef<Set<string>>(new Set());
  // Track the latest processed timestamp to fetch only newer sales
  const lastProcessedTsRef = useRef<string>('1970-01-01T00:00:00Z');

  // ---- Status debounce (as-is) ----
  const statusChangeTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastCommittedStatusAtRef = useRef<number>(Date.now());
  const lastCommittedStatusRef = useRef<StreamStatus>('idle');

  const normalizeTimestamp = useCallback((timestamp: string | Date): string => {
    return typeof timestamp === 'string' ? timestamp : timestamp.toISOString();
  }, []);

  const debouncedSetStatus = useCallback((newStatus: StreamStatus) => {
    // Clear any existing timeout
    if (statusChangeTimeoutRef.current) {
      clearTimeout(statusChangeTimeoutRef.current);
    }

    // For critical statuses, update immediately
    if (newStatus === 'error' || newStatus === 'completed') {
      lastCommittedStatusRef.current = newStatus;
      lastCommittedStatusAtRef.current = Date.now();
      setStatus(newStatus);
      return;
    }

    // Enforce a minimum dwell time to avoid rapid toggling UI flicker
    const MIN_DWELL_MS_BY_STATUS: Partial<Record<StreamStatus, number>> = {
      connecting: 600,
      connected: 800,
      idle: 300,
    };

    const now = Date.now();
    const lastAt = lastCommittedStatusAtRef.current;
    const last = lastCommittedStatusRef.current;
    const minDwell = MIN_DWELL_MS_BY_STATUS[last] ?? 300;
    const elapsed = now - lastAt;
    const delay = Math.max(0, minDwell - elapsed);

    const commit = () => {
      lastCommittedStatusRef.current = newStatus;
      lastCommittedStatusAtRef.current = Date.now();
      setStatus(prev => (prev === newStatus ? prev : newStatus));
    };

    if (delay > 0) {
      statusChangeTimeoutRef.current = setTimeout(commit, delay);
    } else {
      commit();
    }
  }, []);

  const handleStreamComplete = useCallback(() => {
    debouncedSetStatus('completed');
    toast.info('Stream completed - no more live data available from Fabric');
    onStreamComplete();
  }, [onStreamComplete, debouncedSetStatus]);

  const handleStreamError = useCallback((error: Error) => {
    debouncedSetStatus('error');
    toast.error(`Fabric connection failed: ${error.message}`);
    onStreamComplete();
  }, [onStreamComplete, debouncedSetStatus]);

  // Single owner of scheduling; streamSales never sets intervals
  const scheduleNext = useCallback((delayMs: number) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
    timerRef.current = setTimeout(() => {
      if (isRunningRef.current) {
        void streamSales(); // fire-and-forget; guard with inFlightRef inside
      }
    }, delayMs);
  }, []);

  const streamSales = useCallback(async () => {
    if (!isRunningRef.current) {
      console.log('⏸️ streamSales bailed out - not running');
      return;
    }

    // Prevent overlapping polls
    if (inFlightRef.current) {
      console.log('⏭️ Skipping overlapping poll');
      return;
    }
    inFlightRef.current = true;

    const startTime = Date.now();
    console.log('🔄 streamSales started', { isRunning: isRunningRef.current, isInitialLoad, hasExistingData });

    try {
      debouncedSetStatus('connecting');

      if (isInitialLoad) {
        // Initial load: Get ALL data from Fabric SalesStream table
        console.log('📦 Starting initial load...');
        const liveSales = await fabricService.getAllSalesData();
        console.log('📦 Loaded', liveSales.length, 'sales from Fabric SalesStream table in', Date.now() - startTime, 'ms');

        if (liveSales.length > 0) {
          debouncedSetStatus('connected');
          emptyCountRef.current = 0;
          setEmptyResponseCount(0);

          // Set up progress tracking
          setLoadingProgress({
            current: 0,
            total: liveSales.length,
            isLoading: true
          });

          // Stream initial sales one-by-one with a slow delay to mimic real-time
          console.log('📦 Streaming', liveSales.length, 'initial sales one-by-one');
          for (let i = 0; i < liveSales.length; i += 1) {
            if (!isRunningRef.current) {
              console.log('⏸️ Initial load interrupted at item', i);
              return;
            }
            const sale = liveSales[i];
            if (!sale) {
              console.log('⚠️ Skipping null sale at index', i);
              continue;
            }
            const normalizedSale = {
              ...sale,
              timestamp: normalizeTimestamp(sale.timestamp)
            };
            // Skip if we've already processed this sale id
            if (processedSaleIdsRef.current.has(normalizedSale.id)) {
              console.log('⏭️ Skipping duplicate sale', normalizedSale.id);
              continue;
            }
            processedSaleIdsRef.current.add(normalizedSale.id);
            console.log('✅ Processing sale', i + 1, 'of', liveSales.length, ':', normalizedSale.product);
            onNewSale(normalizedSale);

            // Decrement inventory for this sale (best-effort)
            fabricService.recordInventoryAdjustment({
              productName: normalizedSale.product,
              store: normalizedSale.store,
              deltaQuantity: -Number(normalizedSale.quantity || 1),
              timestamp: normalizedSale.timestamp,
              adjustmentId: normalizedSale.id
            });
            
            // ✨ NEW: Check if this inventory adjustment triggers a reorder
            try {
              const reorderingService = getReorderingService();
              await reorderingService.processInventoryAdjustment(normalizedSale.product);
            } catch (error) {
              console.warn('⚠️ Reordering check failed for', normalizedSale.product, ':', error);
            }

            // Update progress
            setLoadingProgress(prev => ({
              ...prev,
              current: prev.current + 1
            }));

            // Slow delay between items to create real-time impression
            console.log('⏳ Waiting', TIMING.SALES_STREAM_INTERVAL, 'ms before next item...');
            await new Promise(resolve => setTimeout(resolve, TIMING.SALES_STREAM_INTERVAL));
          }
          console.log('✅ Initial load complete -', liveSales.length, 'sales loaded');
          setLoadingProgress(prev => ({ ...prev, isLoading: false }));
          setIsInitialLoad(false);

          // Ensure any queued inventory adjustments are flushed
          await fabricService.flushInventoryAdjustmentsNow();

          // Move into monitoring cadence
          scheduleNext(TIMING.SALES_STREAM_INTERVAL);
        } else {
          // No initial data
          emptyCountRef.current++;
          setEmptyResponseCount(emptyCountRef.current);

          if (emptyCountRef.current >= MAX_EMPTY_RESPONSES) {
            handleStreamComplete();
            return;
          }
          setIsInitialLoad(false);

          // Move into monitoring cadence regardless
          scheduleNext(TIMING.SALES_STREAM_INTERVAL);
        }
      } else {
        // Monitor for new data (only after initial load is complete)
        if (!isRunningRef.current) {
          console.log('⏸️ Monitoring bailed out - not running');
          return;
        }

        // Safety margin to avoid missing slightly late-ingested rows
        const sinceMs = new Date(lastProcessedTsRef.current).getTime();
        const safeSinceIso = new Date(Math.max(0, sinceMs - 2000)).toISOString();

        console.log('🔍 Monitoring for new sales since (safe):', safeSinceIso);
        const recentSales = await fabricService.getSalesSince(safeSinceIso, 500);
        console.log('🔍 Monitoring - Fabric returned:', recentSales.length, 'new sales in', Date.now() - startTime, 'ms');

        if (recentSales.length > 0) {
          debouncedSetStatus('connected');
          emptyCountRef.current = 0;
          setEmptyResponseCount(0);

          // Add new sales
          console.log('📦 Processing', recentSales.length, 'new sales...');
          for (const sale of recentSales) {
            if (!isRunningRef.current) return;
            if (!sale) continue;

            const normalizedSale = {
              ...sale,
              timestamp: normalizeTimestamp(sale.timestamp)
            };

            // Local idempotency
            if (processedSaleIdsRef.current.has(normalizedSale.id)) {
              continue;
            }
            processedSaleIdsRef.current.add(normalizedSale.id);

            console.log('✅ Adding new sale:', normalizedSale.product, 'from', normalizedSale.store);
            onNewSale(normalizedSale);

            // Decrement inventory for this sale (best-effort)
            fabricService.recordInventoryAdjustment({
              productName: normalizedSale.product,
              store: normalizedSale.store,
              deltaQuantity: -Number(normalizedSale.quantity || 1),
              timestamp: normalizedSale.timestamp,
              adjustmentId: normalizedSale.id
            });

            // Reorder check (best-effort)
            try {
              const reorderingService = getReorderingService();
              await reorderingService.processInventoryAdjustment(normalizedSale.product);
            } catch (error) {
              console.warn('⚠️ Reordering check failed for', normalizedSale.product, ':', error);
            }

            // Advance the watermark to the latest processed timestamp
            lastProcessedTsRef.current = normalizedSale.timestamp;
          }

          // Flush after batch
          await fabricService.flushInventoryAdjustmentsNow();

          // Normal cadence while we keep getting data
          scheduleNext(TIMING.SALES_STREAM_INTERVAL);
        } else {
          // No new data; increase backoff but do not complete prematurely
          emptyCountRef.current++;
          setEmptyResponseCount(emptyCountRef.current);
          console.log('📭 No new sales found, empty count:', emptyCountRef.current, '/', MAX_EMPTY_RESPONSES);

          if (emptyCountRef.current >= MAX_EMPTY_RESPONSES) {
            // Switch to a slower polling backoff instead of completing
            console.log('🐌 Switching to backoff mode:', TIMING.EMPTY_BACKOFF_MS, 'ms');
            emptyCountRef.current = 0; // reset counter after switching pace
            scheduleNext(TIMING.EMPTY_BACKOFF_MS);
          } else {
            scheduleNext(TIMING.SALES_STREAM_INTERVAL);
          }
        }
      }
    } catch (error: any) {
      // If later you adopt AbortController in FabricService, treat AbortError as benign
      if (error?.name === 'AbortError') {
        console.log('🛑 Poll aborted (benign):', error.message);
        scheduleNext(TIMING.SALES_STREAM_INTERVAL);
      } else {
        handleStreamError(error as Error);
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [
    isInitialLoad,
    fabricService,
    normalizeTimestamp,
    onNewSale,
    handleStreamComplete,
    handleStreamError,
    debouncedSetStatus, // used inside
    hasExistingData,    // for logs only; harmless if included
    scheduleNext
  ]);

  useEffect(() => {
    console.log('🎛️ useFabricStream effect triggered', { isRunning, hasExistingData });
    isRunningRef.current = isRunning;

    // Stop: clear timer, reset state
    if (!isRunning) {
      console.log('⏹️ Stream stopped, clearing timer');
      setStatus('idle');
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = undefined;
      }
      return;
    }

    // Reset state when starting
    console.log('▶️ Stream starting, resetting state');
    setIsInitialLoad(!hasExistingData);
    emptyCountRef.current = 0;
    setEmptyResponseCount(0);
    // Reset processed-sale idempotency tracker on each new run
    processedSaleIdsRef.current = new Set();

    // Only on a true reset (no existing data) do we move the watermark forward to now
    // This prevents replays on pause/resume while allowing a clean start after reset
    if (!hasExistingData) {
      lastProcessedTsRef.current = new Date().toISOString();
      console.log('🔄 Reset mode: watermark set to', lastProcessedTsRef.current);
    } else {
      console.log('▶️ Resume mode: keeping watermark at', lastProcessedTsRef.current);
    }

    // Kick off immediately; subsequent runs are scheduled by streamSales
    console.log('🚀 Starting immediate stream call');
    scheduleNext(0);

    return () => {
      console.log('🧹 useFabricStream cleanup');
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = undefined;
      }
    };
  }, [isRunning, hasExistingData, scheduleNext]);

  return {
    status,
    emptyResponseCount,
    isInitialLoad,
    loadingProgress
  };
}

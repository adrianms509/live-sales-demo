import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for key-value storage using localStorage
 * Replaces @github/spark useKV hook functionality
 */
export function useKV<T>(key: string, defaultValue?: T): [T | undefined, (value: T | undefined | ((prev: T | undefined) => T | undefined)) => void] {
  const [storedValue, setStoredValue] = useState<T | undefined>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return defaultValue;
    }
  });

  const setValue = useCallback((value: T | undefined | ((prev: T | undefined) => T | undefined)) => {
    try {
      const newValue = typeof value === 'function' ? (value as Function)(storedValue) : value;
      setStoredValue(newValue);
      if (newValue === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(newValue));
      }
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  // Sync with localStorage changes from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key) {
        try {
          const newValue = e.newValue ? JSON.parse(e.newValue) : defaultValue;
          setStoredValue(newValue);
        } catch (error) {
          console.warn(`Error parsing localStorage value for key "${key}":`, error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, defaultValue]);

  return [storedValue, setValue];
}

export default useKV;

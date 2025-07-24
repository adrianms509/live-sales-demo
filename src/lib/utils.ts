import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Safely converts a timestamp value to a Date object
 * Handles both Date objects and string timestamps from KV storage
 */
export function ensureDate(timestamp: Date | string): Date {
  if (timestamp instanceof Date) {
    return timestamp;
  }
  return new Date(timestamp);
}

/**
 * Formats a timestamp as a localized time string
 * Safely handles both Date objects and string timestamps
 */
export function formatTime(timestamp: Date | string, locale: string = 'en-US'): string {
  return ensureDate(timestamp).toLocaleTimeString(locale);
}

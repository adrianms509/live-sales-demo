/**
 * Application Configuration
 * Centralized app-level configuration and environment setup
 */

import { AppConfiguration } from '../types';

class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

/**
 * Validates required environment variables and provides defaults
 */
export function getAppConfiguration(): AppConfiguration {
  // Validate required Fabric configuration
  const fabricEndpoint = import.meta.env.VITE_FABRIC_ENDPOINT;
  const fabricDatabase = import.meta.env.VITE_FABRIC_DATABASE;
  
  if (!fabricEndpoint || !fabricDatabase) {
    throw new ConfigurationError(
      'Missing required Fabric configuration. Please check your .env file and ensure VITE_FABRIC_ENDPOINT and VITE_FABRIC_DATABASE are set.'
    );
  }

  // Validate endpoint format
  if (!fabricEndpoint.startsWith('https://') || !fabricEndpoint.includes('kusto')) {
    throw new ConfigurationError(
      'Invalid Fabric endpoint format. Expected format: https://your-cluster.z0.kusto.fabric.microsoft.com'
    );
  }

  return {
    fabric: {
      endpoint: fabricEndpoint,
      database: fabricDatabase,
      isEnabled: true,
    },
    demo: {
      salesInterval: 500,
      initialLoadDelay: 500,
      maxVisibleSales: 20,
    },
  };
}

/**
 * Returns the proxy endpoint URL for API calls
 */
export function getProxyEndpoint(): string {
  const port = parseInt(import.meta.env.PROXY_PORT || '3001');
  return `http://localhost:${port}`;
}

/**
 * Validates if the application is properly configured
 */
export function validateAppConfiguration(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  try {
    getAppConfiguration();
  } catch (error) {
    if (error instanceof ConfigurationError) {
      errors.push(error.message);
    } else {
      errors.push('Unknown configuration error occurred');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}


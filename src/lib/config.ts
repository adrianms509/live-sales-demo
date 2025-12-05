/**
 * Application Configuration Service
 * Centralized configuration management with validation and error handling
 */

export interface AppConfig {
  fabric: {
    endpoint: string;
    database: string;
    isEnabled: boolean;
  };
  app: {
    name: string;
    version: string;
  };
  proxy: {
    port: number;
    frontendUrl: string;
  };
  demo: {
    salesInterval: number;
    initialLoadDelay: number;
    maxVisibleSales: number;
  };
}

class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

/**
 * Validates required environment variables and provides defaults
 */
export function getConfiguration(): AppConfig {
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
    app: {
      name: import.meta.env.VITE_APP_NAME || 'Hornbach Real-Time Sales Dashboard',
      version: import.meta.env.VITE_APP_VERSION || '1.0.0',
    },
    proxy: {
      port: parseInt(import.meta.env.PROXY_PORT || '3001'),
      frontendUrl: import.meta.env.FRONTEND_URL || 'http://localhost:5173',
    },
    demo: {
      salesInterval: parseInt(import.meta.env.VITE_SALES_INTERVAL || '500'),
      initialLoadDelay: parseInt(import.meta.env.VITE_INITIAL_LOAD_DELAY || '500'),
      maxVisibleSales: parseInt(import.meta.env.VITE_MAX_VISIBLE_SALES || '20'),
    },
  };
}

/**
 * Returns the proxy endpoint URL for API calls
 */
export function getProxyEndpoint(): string {
  // In browsers (production), use same-origin so calls go to the container app domain
  if (typeof window !== 'undefined') {
    return '';
  }
  // In server-side or tooling contexts, fall back to localhost (useful for dev scripts/tests)
  const port = parseInt(import.meta.env.PROXY_PORT || '3001');
  return `http://localhost:${port}`;
}

/**
 * Validates if the application is properly configured
 */
export function validateConfiguration(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  try {
    getConfiguration();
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

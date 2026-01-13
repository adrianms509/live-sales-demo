import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current file directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from root directory
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  server: {
    port: process.env.PORT || process.env.PROXY_PORT || 3001,
    environment: process.env.NODE_ENV || 'development',
  },
  
  cors: {
    allowedOrigins: (process.env.FRONTEND_URLS
      || process.env.FRONTEND_URL
      || 'http://localhost:5173,http://localhost:4173')
      .split(',')
      .map(o => o.trim())
      .filter(Boolean),
  },
  
  azure: {
    tenantId: process.env.AZURE_TENANT_ID,
    clientId: process.env.AZURE_CLIENT_ID,
    clientSecret: process.env.AZURE_CLIENT_SECRET,
    kustoScope: 'https://kusto.kusto.windows.net/.default',
  },
  
  fabric: {
    endpoint: process.env.VITE_FABRIC_ENDPOINT,
    database: process.env.VITE_FABRIC_DATABASE,
    allowedTables: (process.env.INGEST_ALLOWED_TABLES || 'InventoryAdjustments,PurchaseOrders,Inventory,ProductMaster,InventoryEvents,SalesStream')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
    // Control whether to drop & recreate tables on server startup. Set to 'true' to repopulate.
    repopulateOnStartup: (process.env.REPOPULATE_DB_ON_STARTUP || 'false').toLowerCase() === 'true',
    continuousExportId: process.env.CONTINUOUS_EXPORT_ID || 'MirroringContinuousExport-62a4ceea-6eef-47ca-80e0-838e91f76721',
  },
  
  openai: {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT,
    apiKey: process.env.AZURE_OPENAI_API_KEY,
    apiVersion: process.env.AZURE_OPENAI_API_VERSION,
    deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o',
  },
  
  timeouts: {
    fabricQuery: 30000,
    fabricIngest: 30000,
    openaiChat: 30000,
  },
  
  cache: {
    tokenBufferMs: 60000, // 1 minute buffer before token expiry
  },
};

// Validation
export function validateConfig() {
  const errors = [];
  
  if (!config.azure.tenantId && !config.azure.clientId) {
    errors.push('Missing Azure AD configuration for authentication');
  }
  
  if (!config.fabric.endpoint) {
    errors.push('FABRIC_ENDPOINT is required');
  }
  
  if (!config.fabric.database) {
    errors.push('FABRIC_DATABASE is required');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

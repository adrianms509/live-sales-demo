import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, validateConfig } from './src/config/index.js';
import { configureCors, configureHelmet, configureRateLimit, addCorrelationId, logRequests } from './src/middleware/security.js';
import fabricRoutes from './src/routes/fabricRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import healthRoutes from './src/routes/healthRoutes.js';
import { createErrorResponse, structuredLog } from './src/utils/helpers.js';
import dbPopulate from './src/utils/dbPopulate.js';

// Get directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Validate configuration on startup
try {
  validateConfig();
} catch (error) {
  console.error('❌ Configuration validation failed:', error.message);
  process.exit(1);
}

const app = express();

// Serve static files FIRST (before any other middleware to avoid interference)
const distPath = path.join(__dirname, '..', 'dist');
app.use('/assets', express.static(path.join(distPath, 'assets'), {
  maxAge: '1d',
  etag: true,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css');
    } else if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    }
  }
}));

// Serve other static files
app.use(express.static(distPath, {
  maxAge: '1d',
  etag: true
}));

// Security and performance middleware (after static assets)
app.use(configureHelmet());
app.use(configureCors());
app.use(configureRateLimit());
app.use(compression());

// Logging and correlation (for API routes only)
app.use(addCorrelationId);
app.use(logRequests);

// Request processing middleware (only for API routes)
app.use('/api', express.json({ limit: '10mb' }));
app.use('/api', express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/health', healthRoutes);
app.use('/api/fabric', fabricRoutes);
app.use('/api/chat', chatRoutes);

// Global error handler (before catch-all route)
app.use((error, req, res, next) => {
  structuredLog('error', 'Unhandled error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method
  }, req.correlationId);
  
  // Check if this is an API request or static asset
  const isApiRequest = req.url.startsWith('/api') || req.url.startsWith('/health');
  
  if (isApiRequest) {
    // For API requests, return JSON
    const message = config.server.environment === 'production' 
      ? 'Internal server error' 
      : error.message;
    res.status(500).json(createErrorResponse(message, 500));
  } else {
    // For static assets or other requests, just return 500 without JSON
    res.status(500).send('Internal Server Error');
  }
});

// All remaining requests return the React app (SPA fallback)
// This must be LAST, after static files, API routes, and error handler
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('\n🛑 Received SIGINT, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed successfully');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed successfully');
    process.exit(0);
  });
});

// Start server (ensure DB tables exist first)
async function startServer() {
  try {
    if (config.fabric.repopulateOnStartup) {
      console.log('⚠️ REPOPULATE_DB_ON_STARTUP is enabled — will drop & recreate Fabric tables');
      await dbPopulate();

      // Flip the in-memory flag so subsequent logic knows we already repopulated this run
      process.env.REPOPULATE_DB_ON_STARTUP = 'false';
      config.fabric.repopulateOnStartup = false;
      console.log('ℹ️ REPOPULATE_DB_ON_STARTUP flag set to false in memory after repopulation');
    } else {
      console.log('ℹ️ REPOPULATE_DB_ON_STARTUP not enabled — skipping DB repopulation on startup');
    }
  } catch (err) {
    console.error('❌ Failed to populate DB tables on startup:', err.message || err);
    // Continue startup if fabric is not available in dev environments? Exit to be safe.
    process.exit(1);
  }

  const server = app.listen(config.server.port, () => {
    structuredLog('info', 'Server started', {
      port: config.server.port,
      environment: config.server.environment,
      corsOrigins: config.cors.allowedOrigins,
      fabricEndpoint: config.fabric.endpoint ? 'configured' : 'missing',
      openaiEndpoint: config.openai.endpoint ? 'configured' : 'missing'
    });
    
    console.log(`🚀 Fabric proxy server running on http://localhost:${config.server.port}`);
    console.log(`📡 Ready to proxy requests to Fabric Event House`);
    console.log(`🌐 CORS enabled for origins:`);
    config.cors.allowedOrigins.forEach(o => console.log(`   - ${o}`));
  });
}

startServer();

export default app;

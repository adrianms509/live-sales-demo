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

// Security and performance middleware
app.use(configureHelmet());
app.use(configureCors());
app.use(configureRateLimit());
app.use(compression());

// Request processing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging and correlation
app.use(addCorrelationId);
app.use(logRequests);

// Routes
app.use('/health', healthRoutes);
app.use('/api/fabric', fabricRoutes);
app.use('/api/chat', chatRoutes);

// Serve static files from the React app in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// All remaining requests return the React app, so it can handle routing
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Global error handler
app.use((error, req, res, next) => {
  structuredLog('error', 'Unhandled error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method
  }, req.correlationId);
  
  // Don't expose internal errors in production
  const message = config.server.environment === 'production' 
    ? 'Internal server error' 
    : error.message;
    
  res.status(500).json(createErrorResponse(message, 500));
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

// Start server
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

export default app;

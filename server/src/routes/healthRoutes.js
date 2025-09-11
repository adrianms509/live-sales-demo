import express from 'express';
import { config } from '../config/index.js';
import { authService } from '../services/authService.js';
import { openaiService } from '../services/openaiService.js';
import { asyncHandler } from '../utils/helpers.js';

const router = express.Router();

/**
 * GET /health
 * Basic health check endpoint
 */
router.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Fabric proxy server running',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: config.server.environment,
    features: {
      fabric: 'enabled',
      azureOpenAI: openaiService.isConfigured() ? 'enabled' : 'disabled'
    }
  });
});

/**
 * GET /health/detailed
 * Detailed health check with service status
 */
router.get('/detailed', asyncHandler(async (req, res) => {
  const healthStatus = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: config.server.environment,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    services: {}
  };

  // Check Azure authentication
  try {
    await authService.getBearerToken();
    healthStatus.services.authentication = { status: 'ok', message: 'Token acquired successfully' };
  } catch (error) {
    healthStatus.services.authentication = { status: 'error', message: error.message };
    healthStatus.status = 'degraded';
  }

  // Check OpenAI service
  healthStatus.services.openai = {
    status: openaiService.isConfigured() ? 'ok' : 'disabled',
    message: openaiService.isConfigured() ? 'Configured and ready' : 'Not configured - using fallback'
  };

  // Check Fabric configuration
  healthStatus.services.fabric = {
    status: config.fabric.endpoint && config.fabric.database ? 'ok' : 'error',
    message: config.fabric.endpoint && config.fabric.database ? 'Configured' : 'Missing endpoint or database configuration',
    allowedTables: config.fabric.allowedTables
  };

  if (!config.fabric.endpoint || !config.fabric.database) {
    healthStatus.status = 'error';
  }

  res.json(healthStatus);
}));

/**
 * GET /health/readiness
 * Kubernetes-style readiness probe
 */
router.get('/readiness', asyncHandler(async (req, res) => {
  try {
    // Check if we can acquire a token (basic auth test)
    await authService.getBearerToken();
    
    // Check required configuration
    if (!config.fabric.endpoint || !config.fabric.database) {
      throw new Error('Missing required Fabric configuration');
    }
    
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ 
      status: 'not ready', 
      error: error.message 
    });
  }
}));

/**
 * GET /health/liveness
 * Kubernetes-style liveness probe
 */
router.get('/liveness', (req, res) => {
  res.status(200).json({ 
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;

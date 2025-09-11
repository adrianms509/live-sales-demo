import { createErrorResponse, validateRequiredFields } from '../utils/helpers.js';

/**
 * Middleware to validate Fabric query requests
 */
export function validateFabricQuery(req, res, next) {
  try {
    const { query, endpoint, database } = req.body || {};
    
    validateRequiredFields(req.body, ['query', 'endpoint', 'database']);
    
    // Additional query validation
    if (typeof query !== 'string' || query.trim().length === 0) {
      return res.status(400).json(createErrorResponse('Query must be a non-empty string', 400));
    }
    
    if (query.length > 10000) {
      return res.status(400).json(createErrorResponse('Query too long (max 10,000 characters)', 400));
    }
    
    next();
  } catch (error) {
    res.status(400).json(createErrorResponse(error.message, 400));
  }
}

/**
 * Middleware to validate Fabric ingest requests
 */
export function validateFabricIngest(req, res, next) {
  try {
    const { table, rows } = req.body || {};
    
    validateRequiredFields(req.body, ['table', 'rows']);
    
    // Additional validation
    if (!Array.isArray(rows)) {
      return res.status(400).json(createErrorResponse('Rows must be an array', 400));
    }
    
    if (rows.length === 0) {
      return res.status(400).json(createErrorResponse('Rows array cannot be empty', 400));
    }
    
    if (rows.length > 1000) {
      return res.status(400).json(createErrorResponse('Too many rows (max 1,000)', 400));
    }
    
    // Validate table name
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(table)) {
      return res.status(400).json(createErrorResponse('Invalid table name format', 400));
    }
    
    next();
  } catch (error) {
    res.status(400).json(createErrorResponse(error.message, 400));
  }
}

/**
 * Middleware to validate chat requests
 */
export function validateChatRequest(req, res, next) {
  try {
    const { message } = req.body || {};
    
    validateRequiredFields(req.body, ['message']);
    
    if (typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json(createErrorResponse('Message must be a non-empty string', 400));
    }
    
    if (message.length > 1000) {
      return res.status(400).json(createErrorResponse('Message too long (max 1,000 characters)', 400));
    }
    
    next();
  } catch (error) {
    res.status(400).json(createErrorResponse(error.message, 400));
  }
}

/**
 * Middleware to validate table clear requests
 */
export function validateTableClear(req, res, next) {
  try {
    const { table } = req.body || {};
    
    validateRequiredFields(req.body, ['table']);
    
    // Validate table name
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(table)) {
      return res.status(400).json(createErrorResponse('Invalid table name format', 400));
    }
    
    next();
  } catch (error) {
    res.status(400).json(createErrorResponse(error.message, 400));
  }
}

// Utility functions for common operations

/**
 * Creates an AbortController with timeout and cleanup function
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {Object} Object with controller and cleanup function
 */
export function createTimeoutController(timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  
  return {
    controller,
    cleanup: () => clearTimeout(timeout)
  };
}

/**
 * Safely parse JSON, returning original string if parsing fails
 * @param {string} text - Text to parse
 * @returns {any} Parsed JSON or original text
 */
export function parseJsonSafely(text) {
  if (!text) return text;
  
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Create standardized error response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {any} details - Additional error details
 * @returns {Object} Standardized error object
 */
export function createErrorResponse(message, statusCode = 500, details = null) {
  const error = {
    error: message,
    status: statusCode,
    timestamp: new Date().toISOString()
  };
  
  if (details) {
    error.details = details;
  }
  
  return error;
}

/**
 * Validate request body against required fields
 * @param {Object} body - Request body to validate
 * @param {string[]} requiredFields - Array of required field names
 * @throws {Error} If validation fails
 */
export function validateRequiredFields(body, requiredFields) {
  const missing = requiredFields.filter(field => 
    body[field] === undefined || body[field] === null || body[field] === ''
  );
  
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }
}

/**
 * Sanitize endpoint URL for logging (hide sensitive parts)
 * @param {string} endpoint - Full endpoint URL
 * @returns {string} Sanitized URL
 */
export function sanitizeEndpointForLogging(endpoint) {
  if (!endpoint) return endpoint;
  return endpoint.replace(/:\/\/.+?\//, '://***redacted***/');
}

/**
 * Create correlation ID for request tracing
 * @returns {string} Unique correlation ID
 */
export function createCorrelationId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Log with correlation ID and structured format
 * @param {string} level - Log level (info, warn, error)
 * @param {string} message - Log message
 * @param {Object} meta - Additional metadata
 * @param {string} correlationId - Request correlation ID
 */
export function structuredLog(level, message, meta = {}, correlationId = null) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    message,
    ...meta
  };
  
  if (correlationId) {
    logEntry.correlationId = correlationId;
  }
  
  console.log(JSON.stringify(logEntry));
}

/**
 * Async wrapper for better error handling
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Wrapped function
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

import express from 'express';
import { fabricService } from '../services/fabricService.js';
import { validateFabricQuery, validateFabricIngest, validateTableClear } from '../middleware/validation.js';
import { asyncHandler } from '../utils/helpers.js';

const router = express.Router();

/**
 * POST /api/fabric/query
 * Execute a query against Fabric Event House
 */
router.post('/query', validateFabricQuery, asyncHandler(async (req, res) => {
  const { query, endpoint, database } = req.body;
  
  const result = await fabricService.executeQuery(query, endpoint, database);
  res.json(result);
}));

/**
 * POST /api/fabric/ingest
 * Ingest rows into a Fabric table
 */
router.post('/ingest', validateFabricIngest, asyncHandler(async (req, res) => {
  const { table, rows, endpoint, database } = req.body;
  
  const result = await fabricService.ingestRows(table, rows, endpoint, database);
  res.json(result);
}));

/**
 * POST /api/fabric/clear
 * Clear data from a Fabric table (uses nuclear method by default)
 */
router.post('/clear', validateTableClear, asyncHandler(async (req, res) => {
  const { table, endpoint, database, force = true } = req.body;
  
  try {
    console.log(`🧹 Starting clear operation for table: ${table}${force ? ' (nuclear mode)' : ''}`);
    
    const result = force 
      ? await fabricService.forceTableClear(table, endpoint, database)
      : await fabricService.clearTable(table, endpoint, database);
    
    if (result && result.ok) {
      console.log(`✅ Clear operation completed successfully using method: ${result.method}`);
      res.json({ 
        success: true, 
        message: `Table ${table} cleared successfully`, 
        method: result.method,
        rowsRemaining: result.rowsRemaining || 0,
        details: result 
      });
    } else {
      console.error(`❌ Clear operation failed for table: ${table}`);
      res.status(500).json({ 
        success: false, 
        error: 'Clear operation failed', 
        details: result 
      });
    }
  } catch (error) {
    console.error(`💥 Clear operation threw error for table ${table}:`, error.message);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to clear table data',
      details: error.message,
      table: table
    });
  }
}));

/**
 * POST /api/fabric/force-clear
 * Force clear data from a Fabric table (nuclear method - drop and recreate)
 */
router.post('/force-clear', validateTableClear, asyncHandler(async (req, res) => {
  const { table, endpoint, database } = req.body;
  
  try {
    console.log(`🚀 Starting nuclear clear operation for table: ${table}`);
    const result = await fabricService.forceTableClear(table, endpoint, database);
    
    if (result && result.ok) {
      console.log(`✅ Nuclear clear operation completed successfully using method: ${result.method}`);
      res.json({ 
        success: true, 
        message: `Table ${table} nuclear cleared successfully`, 
        method: result.method,
        rowsRemaining: result.rowsRemaining || 0,
        details: result 
      });
    } else {
      console.error(`❌ Nuclear clear operation failed for table: ${table}`);
      res.status(500).json({ 
        success: false, 
        error: 'Nuclear clear operation failed', 
        details: result 
      });
    }
  } catch (error) {
    console.error(`💥 Nuclear clear operation threw error for table ${table}:`, error.message);
    
    res.status(500).json({ 
      success: false, 
      error: 'Nuclear clear operation failed',
      details: error.message,
      table: table
    });
  }
}));

/**
 * POST /api/fabric/create-table
 * Create a table with the proper schema
 */
router.post('/create-table', validateTableClear, asyncHandler(async (req, res) => {
  const { table, endpoint, database } = req.body;
  
  try {
    console.log(`🏗️ Starting table creation for: ${table}`);
    const result = await fabricService.createTable(table, endpoint, database);
    
    if (result && result.ok) {
      console.log(`✅ Table creation completed successfully using method: ${result.method}`);
      res.json({ 
        success: true, 
        message: `Table ${table} created successfully`, 
        method: result.method,
        details: result 
      });
    } else {
      console.error(`❌ Table creation failed for: ${table}`);
      res.status(500).json({ 
        success: false, 
        error: 'Table creation failed', 
        details: result 
      });
    }
  } catch (error) {
    console.error(`💥 Table creation threw error for ${table}:`, error.message);
    
    // Check if table already exists
    if (error.message.includes('already exists') || error.message.includes('EntityAlreadyExists')) {
      res.json({
        success: true,
        message: `Table ${table} already exists`,
        method: 'already_exists',
        details: 'Table was already present'
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Table creation failed',
        details: error.message,
        table: table
      });
    }
  }
}));

/**
 * GET /api/fabric/continuous-exports
 * List continuous exports (for debugging purposes)
 */
router.get('/continuous-exports', asyncHandler(async (req, res) => {
  try {
    console.log('🔍 Listing continuous exports...');
    
    const result = await fabricService.executeQuery('.show continuous-exports');
    
    res.json({
      success: true,
      exports: result?.Tables?.[0]?.Rows || [],
      columns: result?.Tables?.[0]?.Columns || [],
      message: 'Retrieved continuous exports list'
    });
  } catch (error) {
    console.error('❌ Failed to list continuous exports:', error.message);
    
    res.status(500).json({
      success: false,
      error: 'Failed to list continuous exports',
      details: error.message
    });
  }
}));

export default router;

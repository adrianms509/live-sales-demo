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
 * Clear data from a Fabric table
 */
router.post('/clear', validateTableClear, asyncHandler(async (req, res) => {
  const { table, endpoint, database } = req.body;
  
  const result = await fabricService.clearTable(table, endpoint, database);
  res.json(result);
}));

export default router;

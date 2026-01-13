import { fabricService } from '../services/fabricService.js';
import { config } from '../config/index.js';
import fs from 'fs';
import path from 'path';
import csvParser from 'csv-parser';

const TESTDATA_DIR = path.join(process.cwd(), 'server', 'data', 'testdata');

async function parseCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', data => results.push(data))
      .on('end', () => resolve(results))
      .on('error', err => reject(err));
  });
}

/**
 * Create required Fabric tables during server startup.
 * Drops existing tables and recreates them using the schemas in fabricService.
 */
export async function dbPopulate() {
  const tables = config.fabric.allowedTables;

  console.log('🧩 dbPopulate: Ensuring Fabric tables exist:', tables.join(', '));

  for (const table of tables) {
    try {
      console.log(`🧹 dbPopulate: dropping table if exists -> ${table}`);
      // dropTable safely handles 'table does not exist'
      await fabricService.dropTable(table, config.fabric.endpoint, config.fabric.database);
    } catch (err) {
      console.warn(`⚠️ dbPopulate: dropTable failed for ${table}:`, err.message || err);
    }

    try {
      console.log(`🏗️ dbPopulate: creating table -> ${table}`);
      await fabricService.createTable(table, config.fabric.endpoint, config.fabric.database);
      console.log(`✅ dbPopulate: table created -> ${table}`);
      // After creating the table, attempt to load test CSV if available
      try {
        const csvPath = path.join(TESTDATA_DIR, `${table}.csv`);
        if (fs.existsSync(csvPath)) {
          console.log(`📄 Found test data for ${table} at ${csvPath} — ingesting...`);
          const rows = await parseCsvFile(csvPath);
          if (rows.length > 0) {
            await fabricService.ingestRows(table, rows, config.fabric.endpoint, config.fabric.database);
            console.log(`✅ Ingested ${rows.length} rows into ${table}`);
          } else {
            console.log(`ℹ️ Test CSV for ${table} is empty, skipping ingest`);
          }
        }
      } catch (ingestErr) {
        console.warn(`⚠️ dbPopulate: ingest for ${table} failed:`, ingestErr.message || ingestErr);
      }
    } catch (err) {
      console.error(`❌ dbPopulate: createTable failed for ${table}:`, err.message || err);
      throw err;
    }
  }

  console.log('🎉 dbPopulate: completed table creation');
}

export default dbPopulate;

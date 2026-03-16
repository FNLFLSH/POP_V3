import { readFileSync } from 'fs';
import { join } from 'path';
import pool from './connection.js';

// Migrations to run in order
// Note: 001_initial_schema.sql should already be applied to your existing database
const migrations = [
  { file: '002_add_unique_constraints.sql', name: 'Unique Constraints' },
  { file: '003_add_spatial_tables.sql', name: 'Spatial Tables (ESM)' },
  // 004_esm_schema.sql is optional - creates separate esm_* tables
  // Uncomment if you want the separate ESM schema instead
  // { file: '004_esm_schema.sql', name: 'ESM Schema (Separate Tables)' },
  { file: '005_conversation_context.sql', name: 'Agent Conversation Sessions' },
];

async function migrate() {
  const client = await pool.connect();
  
  try {
    // Create migration tracking table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT now()
      )
    `);

    await client.query('BEGIN');
    
    for (const migration of migrations) {
      // Check if migration already applied
      const checkResult = await client.query(
        'SELECT version FROM schema_migrations WHERE version = $1',
        [migration.file]
      );

      if (checkResult.rows.length > 0) {
        console.log(`⏭️  Skipping ${migration.name} (already applied)`);
        continue;
      }

      console.log(`🔄 Running migration: ${migration.name}...`);
      
      const migrationPath = join(process.cwd(), '../../database/migrations', migration.file);
      const migrationSQL = readFileSync(migrationPath, 'utf-8');
      
      await client.query(migrationSQL);
      
      // Record migration
      await client.query(
        'INSERT INTO schema_migrations (version) VALUES ($1)',
        [migration.file]
      );
      
      console.log(`✅ Completed: ${migration.name}`);
    }
    
    await client.query('COMMIT');
    console.log('\n✅ All migrations completed successfully');
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch(console.error);


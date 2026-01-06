import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Supabase requires SSL connections, detect from connection string
const isSupabase = process.env.DATABASE_URL?.includes('supabase.co');
const needsSSL = process.env.NODE_ENV === 'production' || isSupabase;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: needsSSL ? { rejectUnauthorized: false } : false,
});

export default pool;


import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ FATAL ERROR: DATABASE_URL is not defined in .env');
  console.error('   Please add DATABASE_URL to your backend/.env file');
  process.exit(1);
}

// Validate Supabase connection string format
// Supabase migrated from old format (db.xxx.supabase.co) to new pooler format
// Old format causes DNS resolution failures (getaddrinfo ENOTFOUND)
if (DATABASE_URL.includes('supabase.co')) {
  const isOldFormat = DATABASE_URL.includes('db.') && DATABASE_URL.match(/db\.[a-z0-9]+\.supabase\.co/);
  const isNewFormat = DATABASE_URL.includes('pooler.supabase.com');
  
  if (isOldFormat && !isNewFormat) {
    console.error('');
    console.error('❌ FATAL ERROR: Invalid Supabase connection string format');
    console.error('');
    console.error('   The old Supabase connection format (db.xxx.supabase.co) no longer works.');
    console.error('   DNS resolution fails, causing "getaddrinfo ENOTFOUND" errors.');
    console.error('');
    console.error('   ✅ REQUIRED: Use the NEW pooler format:');
    console.error('      postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres');
    console.error('');
    console.error('   📍 Get the correct connection string from:');
    console.error('      Supabase Dashboard → Settings → Database → Connection String');
    console.error('      Select "URI" or "Pooler" tab (NOT "Direct")');
    console.error('');
    process.exit(1);
  }
}

// Supabase requires SSL connections, detect from connection string
const isSupabase = DATABASE_URL.includes('supabase.co');
const needsSSL = process.env.NODE_ENV === 'production' || isSupabase;

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: needsSSL ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

export default pool;


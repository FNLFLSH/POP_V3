import pg from 'pg';
import dotenv from 'dotenv';
import dns from 'dns';

dotenv.config();

// Force IPv4 for DNS resolution on Windows (fixes getaddrinfo ENOTFOUND)
if (process.platform === 'win32') {
  dns.setDefaultResultOrder('ipv4first');
}

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ FATAL ERROR: DATABASE_URL is not defined in .env');
  console.error('   Please add DATABASE_URL to your backend/.env file');
  process.exit(1);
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

// Connection event handlers (only log on actual connection/error during use)
pool.on('connect', () => {
  // Connection established - only log if needed for debugging
});

pool.on('error', (err: Error) => {
  // Only log errors during actual database operations, not on startup
  if (err.message.includes('getaddrinfo ENOTFOUND')) {
    console.error('❌ Database connection error: DNS resolution failed');
    console.error('   Check your DATABASE_URL and network connection');
  }
});

export default pool;


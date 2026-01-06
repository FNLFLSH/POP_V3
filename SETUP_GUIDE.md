# POP Tickets Setup Guide

## ✅ Completed Steps

1. ✅ Repository cloned
2. ✅ Backend dependencies installed
3. ✅ Frontend dependencies installed
4. ✅ Environment files created (`.env` files in `backend/` and `frontend/`)

## 🔧 Next Steps to Get Running

### Step 1: Set Up Database

You have two options for the database:

#### Option A: Use Supabase (Recommended for Quick Setup)

1. **Create a Supabase Account**
   - Go to https://supabase.com
   - Sign up for a free account (or sign in if you already have one)

2. **Create a New Project**
   - Click "New Project"
   - Choose an organization (or create one)
   - Enter project details:
     - **Name**: `pop-tickets` (or your preferred name)
     - **Database Password**: Create a strong password (save this!)
     - **Region**: Choose the closest region to you
   - Click "Create new project" (takes 1-2 minutes)

3. **Get Your Connection String**
   - Once the project is ready, go to **Settings** → **Database**
   - Scroll down to **Connection string** section
   - Select **URI** tab
   - Copy the connection string (it looks like: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres`)
   - Replace `[YOUR-PASSWORD]` with the database password you set when creating the project

4. **Update `backend/.env`**
   ```
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.xxxxx.supabase.co:5432/postgres
   ```
   Replace with your actual Supabase connection string.

**Note:** 
- Supabase automatically enables the `uuid-ossp` extension, so migrations will work seamlessly
- Supabase requires SSL connections, which is automatically handled by the connection configuration

#### Option B: Use Local PostgreSQL

**Install PostgreSQL:**

**Option B1: Download PostgreSQL**
- Download from: https://www.postgresql.org/download/windows/
- During installation, remember the password you set for the `postgres` user
- Make sure to add PostgreSQL to your PATH during installation

**Option B2: Use PostgreSQL via Docker**
```bash
docker run --name pop-tickets-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=pop_tickets -p 5432:5432 -d postgres:14
```

**Create the Database:**

Once PostgreSQL is installed and running:

```bash
# Connect to PostgreSQL (you'll be prompted for password)
psql -U postgres

# Then run these commands in psql:
CREATE DATABASE pop_tickets;
\q
```

**Or if you set a password during installation:**
```bash
# Set PGPASSWORD environment variable (Windows PowerShell)
$env:PGPASSWORD="your_password"
createdb -U postgres pop_tickets
```

**Update `backend/.env`:**
```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/pop_tickets
```

Replace `YOUR_PASSWORD` with the password you set during PostgreSQL installation.

### Step 4: Set Up Stripe (for payments)

1. Create a Stripe account at https://stripe.com
2. Go to https://dashboard.stripe.com/test/apikeys
3. Copy your **Publishable key** and **Secret key** (test mode keys start with `pk_test_` and `sk_test_`)
4. Update `backend/.env`:
   - `STRIPE_SECRET_KEY=sk_test_...` (your secret key)
   - `STRIPE_WEBHOOK_SECRET=whsec_...` (you'll get this when setting up webhooks)
5. Update `frontend/.env`:
   - `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` (your publishable key)

**Note:** For webhook secret, you'll need to:
- Install Stripe CLI: https://stripe.com/docs/stripe-cli
- Run: `stripe listen --forward-to localhost:5000/api/webhooks/stripe`
- Copy the webhook signing secret it provides

### Step 5: Generate JWT Secret

Run this command to generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and update `JWT_SECRET` in `backend/.env`.

### Step 6: Run Database Migrations

```bash
cd backend
npm run migrate
```

This will create all the necessary tables in your database.

**Note:** Works the same for both Supabase and local PostgreSQL. Supabase automatically supports the `uuid-ossp` extension needed for migrations.

### Step 7: Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

The backend will run on `http://localhost:5000`
The frontend will run on `http://localhost:5173` (or another port if 5173 is taken)

## 🧪 Testing the Setup

1. **Check backend health:**
   - Visit: http://localhost:5000/health
   - Should return: `{"status":"ok"}`

2. **Check frontend:**
   - Visit: http://localhost:5173
   - Should see the React app

## 📝 Quick Reference

### Database Connection String Format
```
postgresql://username:password@host:port/database_name
```

### Supabase Settings
- Host: `db.xxxxx.supabase.co` (your project-specific host)
- Port: `5432`
- Default user: `postgres`
- Database name: `postgres` (default Supabase database)
- Get connection string from: Supabase Dashboard → Settings → Database → Connection string (URI tab)

### Local PostgreSQL Settings
- Host: `localhost`
- Port: `5432`
- Default user: `postgres`
- Database name: `pop_tickets`

### Environment Variables Checklist

**backend/.env:**
- [ ] `DATABASE_URL` - PostgreSQL connection string (Supabase URI or local PostgreSQL connection)
- [ ] `JWT_SECRET` - Random secure string
- [ ] `STRIPE_SECRET_KEY` - Stripe secret key (starts with `sk_test_`)
- [ ] `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret (starts with `whsec_`)
- [ ] `PORT` - Backend port (default: 5000)

**frontend/.env:**
- [ ] `VITE_API_URL` - Backend API URL (default: http://localhost:5000)
- [ ] `VITE_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key (starts with `pk_test_`)

## 🐛 Troubleshooting

### Database Connection Issues

**If using Supabase:**
- Verify your connection string includes the correct password (replace `[YOUR-PASSWORD]` in the URI)
- Check that your Supabase project is active (not paused)
- Ensure you're using the **URI** connection string format (not Session mode)
- Test connection: The connection string should work directly in your `.env` file

**If using Local PostgreSQL:**
- Make sure PostgreSQL is installed and added to PATH
- Or use Docker option above
- Or use full path to `psql` executable
- Verify PostgreSQL is running: Check Windows Services for "postgresql" service
- Test connection: `psql -U postgres -d pop_tickets`

### General Database Errors
- Verify credentials in `DATABASE_URL`
- Make sure database exists (for local PostgreSQL): `psql -U postgres -l` (lists all databases)
- Check database connection string format is correct
- Ensure you have proper permissions

### Port already in use
- Change `PORT` in `backend/.env` if 5000 is taken
- Update `VITE_API_URL` in `frontend/.env` to match

### Migration errors
- For Supabase: Ensure your connection string is correct and project is active
- For Local PostgreSQL: Make sure database exists and connection string is correct
- Check that you have proper permissions to create tables and extensions


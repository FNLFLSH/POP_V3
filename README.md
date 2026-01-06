# POP Tickets MVP

> This is the ticketing application for POP, part of a bigger project. This MVP focuses on getting all bugs out of the picture.

Multi-tenant ticketing platform with strict data privacy controls.

## Architecture

- **Frontend**: React + TypeScript (Vite)
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL with schema-based organization
- **Payments**: Stripe

## Key Principles

- **Business-level isolation**: Hosts see only their own event data
- **POP-level aggregation**: Admin sees metrics, not raw cross-business data
- **Explicit consent**: All SMS/email opt-ins tracked with audit trail

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Stripe account

### Installation

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### Environment Variables

Create `.env` files:

**backend/.env:**
```
DATABASE_URL=postgresql://user:password@localhost:5432/pop_tickets
JWT_SECRET=your-secret-key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PORT=5000
```

**frontend/.env:**
```
VITE_API_URL=http://localhost:5000
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Database Setup

```bash
# Run migrations
cd backend
npm run migrate
```

### Development

```bash
# Start backend (from backend/)
npm run dev

# Start frontend (from frontend/)
npm run dev
```

## Project Structure

```
POP.Tickets/
├── frontend/          # React app (mobile-first)
├── backend/           # Express API
└── database/          # PostgreSQL migrations
```

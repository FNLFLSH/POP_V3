# POP Tickets Monorepo

> Multi-tenant ticketing platform with strict data privacy controls, plus Event Space Management (ESM) iOS app.

This monorepo contains:
- **Ticketing Web App** - React frontend for hosts and attendees
- **ESM iOS App** - Native iOS app for event space management
- **Shared API** - Express backend serving both applications
- **Shared Database** - PostgreSQL database with multi-tenant architecture

## Architecture

### Applications

- **apps/tickets-web**: React + TypeScript (Vite) - Ticketing web application
- **apps/esm-ios**: Swift + SwiftUI - Event Space Management iOS app

### Services

- **services/api**: Node.js + Express + TypeScript - Shared backend API

### Infrastructure

- **infra/supabase/migrations**: PostgreSQL database migrations
- **infra/env**: Environment variable templates

### Packages

- **packages/types**: Shared TypeScript types (future)
- **packages/permissions**: Shared permission logic (future)

## Key Principles

- **Business-level isolation**: Hosts see only their own event data
- **POP-level aggregation**: Admin sees metrics, not raw cross-business data
- **Explicit consent**: All SMS/email opt-ins tracked with audit trail
- **Shared authentication**: Same JWT tokens work for both web and iOS apps
- **Shared database**: Both apps use the same PostgreSQL database

## Setup

### Prerequisites

- Node.js 18+
- pnpm 8+ (for monorepo management)
- PostgreSQL 14+ (or Supabase)
- Xcode 14+ (for iOS app development)
- Stripe account (for payments)

### Installation

```bash
# Install all dependencies (from root)
pnpm install

# Or install individually:
cd apps/tickets-web && npm install
cd services/api && npm install
```

### Environment Variables

Create `.env` files in each service:

**services/api/.env:**
```
DATABASE_URL=postgresql://user:password@localhost:5432/pop_tickets
JWT_SECRET=your-secret-key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
PORT=5001
```

**apps/tickets-web/.env:**
```
VITE_API_URL=http://localhost:5001
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Database Setup

```bash
# Run migrations
cd services/api
npm run migrate
```

Or from root:
```bash
pnpm migrate
```

### Development

#### Run All Services

```bash
# From root directory
pnpm dev              # Runs both frontend and backend
pnpm dev:web          # Run only web app
pnpm dev:api          # Run only API
```

#### Run Individually

```bash
# Backend
cd services/api
npm run dev

# Frontend
cd apps/tickets-web
npm run dev

# iOS App (requires Xcode)
cd apps/esm-ios
open ESM.xcodeproj
# Then build and run from Xcode
```

## Project Structure

```
pop/
├── apps/
│   ├── tickets-web/        # React frontend (host/admin)
│   │   ├── src/
│   │   ├── package.json
│   │   └── vite.config.ts
│   └── esm-ios/            # Swift iOS app
│       ├── Domain/
│       ├── Views/
│       ├── ESM.xcodeproj/
│       └── README.md
├── services/
│   └── api/                # Express backend
│       ├── src/
│       │   ├── db/
│       │   ├── middleware/
│       │   ├── routes/
│       │   └── services/
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   ├── types/              # Shared TypeScript types (future)
│   └── permissions/        # Shared permission logic (future)
├── infra/
│   ├── supabase/
│   │   └── migrations/     # Database migrations
│   └── env/                # Environment templates
├── package.json            # Root workspace config
├── pnpm-workspace.yaml
└── README.md
```

## Applications

### Tickets Web App

React-based web application for:
- **Hosts**: Create events, manage attendees, view analytics
- **Attendees**: Browse events, purchase tickets, view tickets
- **Admins**: Global analytics and platform management

See [apps/tickets-web/README.md](apps/tickets-web/README.md) for details.

### ESM iOS App

Native iOS application for event space management:
- 3D grid-based event design
- Role-based permissions and views
- Asset and zone management
- Analytics and event intelligence

See [apps/esm-ios/README.md](apps/esm-ios/README.md) for details.

### Shared API

Express backend that serves both applications:
- Authentication (JWT-based)
- Event management
- Ticket processing
- Payments (Stripe)
- Analytics

## Shared Resources

### Authentication

Both apps use the same JWT authentication:
- Login once, use the same token in both apps
- Tokens include: user ID, business ID, role
- API endpoint: `services/api/api/auth/login`

### Database

Both apps share the same PostgreSQL database:
- Multi-tenant architecture
- Business-level data isolation
- Shared tables: `users`, `businesses`, `events`, etc.

### API

The iOS app communicates with the same backend API:
- Base URL: `http://localhost:5001` (development)
- Same endpoints as web app
- Same authentication mechanism

## Development Workflow

1. **Start the backend**: `cd services/api && npm run dev`
2. **Start the web app**: `cd apps/tickets-web && npm run dev`
3. **Open iOS app**: `cd apps/esm-ios && open ESM.xcodeproj`

## Building

```bash
# Build all
pnpm build

# Build specific app
pnpm build:web
pnpm build:api
```

## Testing

```bash
# Run all tests
pnpm test

# Test specific app
cd apps/tickets-web && npm test
cd services/api && npm test
```

## Monorepo Management

This monorepo uses **pnpm workspaces** for JavaScript/TypeScript packages.

- Swift iOS app uses **Swift Package Manager** (separate from pnpm)
- All apps share the same backend API and database
- Environment variables are managed per service

## Next Steps

- [ ] Set up shared TypeScript types package
- [ ] Set up shared permissions package
- [ ] Complete ESM iOS API client integration
- [ ] Set up CI/CD for all apps
- [ ] Add ESM-specific database tables if needed

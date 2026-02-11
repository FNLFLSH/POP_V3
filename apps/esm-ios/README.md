# POP ESM iOS App

A native iOS event space management system with a gamified, spatial, birds-eye UI. This app is part of the POP Tickets monorepo and shares authentication and database with the ticketing web app.

## Overview

POP ESM (Event Space Management) is an iOS application that allows hosts to:
- Design event spaces in a 3D infinite grid
- Assign roles and permissions to different zones
- Manage assets and tasks
- View analytics and event intelligence
- Control camera views and permissions per role

## Architecture

### Engine-Based Architecture (Not MVC)

```
Presentation (SwiftUI)
    ↓
Experience Engine (Scene / Grid / Camera)
    ↓
Domain Engine (Events, Roles, Assets, Permissions)
    ↓
Data + Services (Local first, network later)
```

### Core Engines

1. **Experience Engine** - Visual + Interaction
   - SceneKit-based 3D rendering
   - Infinite grid system
   - Camera control (zoom, pan, focus)
   - Asset placement and visualization
   - Permission masking (fog, greyed zones)

2. **Domain Engine** - Business Logic (UI-agnostic)
   - Core models: Event, Role, User, Permission, Asset, Zone, Task, AnalyticsSnapshot
   - State management
   - Business rules

3. **Permission Engine** - Visibility & Interaction Control
   - Permission resolution
   - Zone masking
   - Camera bounds per role
   - Fog effects

4. **Event Intelligence Engine** - Configuration Generation
   - Questionnaire → System Configuration
   - Rules-based (Phase 1)
   - Generates roles, assets, zones from inputs

## Integration with POP Tickets

### Shared Authentication

- Uses the same JWT tokens from the ticketing web app
- Login once, use the same token in both apps
- API endpoint: `services/api` (Express backend)

### Shared Database

- Uses the same PostgreSQL database as the ticketing system
- Tables: `users`, `businesses`, `events`, etc.
- Multi-tenant architecture with business-level isolation

### API Client

The iOS app communicates with the shared backend API at `services/api`:
- Authentication endpoints: `/api/auth/login`, `/api/auth/signup`
- Event endpoints: `/api/host/events`
- Analytics endpoints: `/api/host/analytics`

## Project Structure

```
apps/esm-ios/
├── Domain/              # Pure Swift models (UI-agnostic)
│   ├── Event.swift
│   ├── Role.swift
│   ├── User.swift
│   ├── Permission.swift
│   ├── Asset.swift
│   ├── Zone.swift
│   ├── Task.swift
│   ├── AnalyticsSnapshot.swift
│   └── DomainEngine.swift
├── Permission/
│   └── PermissionEngine.swift
├── EventIntelligence/
│   └── EventIntelligenceEngine.swift
├── Experience/
│   ├── GridScene.swift
│   └── CameraController.swift
├── Views/
│   ├── IntroView.swift
│   ├── DataIngestionView.swift
│   ├── BuildView.swift
│   └── ExecutionView.swift
├── AppState.swift
├── RootView.swift
├── POPESMApp.swift
├── ESM.xcodeproj/
└── Info.plist
```

## Setup

### Prerequisites

- Xcode 14.0+
- iOS 15.0+ deployment target
- macOS for development

### Building

1. Open `ESM.xcodeproj` in Xcode
2. Select your development team in Signing & Capabilities
3. Build and run (Cmd+R)

### Configuration

The app needs to be configured to connect to the shared backend API:

1. Set the API base URL (default: `http://localhost:5001` for development)
2. Configure authentication token storage (Keychain recommended)
3. Set up database connection if using direct PostgreSQL access (optional)

## User Flow

1. **App Launch** - POP logo animation → Plus button
2. **Login** - Uses shared authentication from ticketing system
3. **Data Ingestion** - Question prompts within grid
4. **Build Phase** - Drag assets onto grid, assign roles
5. **Execution Phase** - Permission-filtered view per role

## Role Types

- **Host** - Full grid access, assign roles, view analytics
- **Ticket Scanner** - Entry zone only, scan tickets
- **Bartender** - Bar zone only, inventory tracking
- **Stage Manager** - Stage + backstage, artist queue
- **Vendor** - Booth only, payments, sales analytics

## Technology Stack

- Swift + SwiftUI
- SceneKit (3D rendering)
- Combine (reactive state)
- Swift Concurrency
- XCTest (domain logic testing)

## Phase 1 Scope

✅ Engine correctness
✅ UX believability
✅ Modular architecture
✅ Permission system foundation

❌ Backend integration (Phase 2 - in progress)
❌ Payments (Phase 2)
❌ Real ticket scanning (Phase 2)
❌ AI models (Phase 2)
❌ Cross-platform (iOS only)

## Design Philosophy

> Build POP ESM like a strategy game editor, not a form-based SaaS app.

The app behaves like a game engine for events, where users design events in a 3D infinite grid, assign roles to smart objects, and each participant sees a permission-filtered view of the same world.

## Development Notes

- This app is part of the POP Tickets monorepo
- Swift dependencies are managed via Swift Package Manager (not npm/pnpm)
- The app shares authentication and database with `apps/tickets-web`
- API client should be created to communicate with `services/api`

## Next Steps

1. Set up API client for backend communication
2. Implement shared authentication flow
3. Align database schema with ticketing system
4. Test end-to-end flow (login → use ESM features)
5. Set up CI/CD for iOS app

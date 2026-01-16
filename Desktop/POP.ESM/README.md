# POP.ESM

A native iOS event space management system with a gamified, spatial, birds-eye UI.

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

## User Flow

1. **App Launch** - POP logo animation → Plus button
2. **Data Ingestion** - Question prompts within grid
3. **Build Phase** - Drag assets onto grid, assign roles
4. **Execution Phase** - Permission-filtered view per role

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

## Project Structure

```
POP.ESM/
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
└── POPESMApp.swift
```

## Phase 1 Scope

✅ Engine correctness
✅ UX believability
✅ Modular architecture
✅ Permission system foundation

❌ Backend (Phase 2)
❌ Payments (Phase 2)
❌ Real ticket scanning (Phase 2)
❌ AI models (Phase 2)
❌ Cross-platform (iOS only)

## Building

This is a SwiftUI iOS app. Open in Xcode and build for iOS 15.0+.

## Design Philosophy

> Build POP ESM like a strategy game editor, not a form-based SaaS app.

The app behaves like a game engine for events, where users design events in a 3D infinite grid, assign roles to smart objects, and each participant sees a permission-filtered view of the same world.


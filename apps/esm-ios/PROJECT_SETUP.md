# POP.ESM Project Setup Guide

## Xcode Project Creation

To create the Xcode project from these source files:

1. **Open Xcode** and create a new project:
   - Choose "iOS" → "App"
   - Product Name: `POPESM`
   - Interface: SwiftUI
   - Language: Swift
   - Minimum iOS Version: **15.0**

2. **Add Source Files**:
   - Delete the default `ContentView.swift` and `POPESMApp.swift` (if auto-generated)
   - Drag all folders and files from this directory into Xcode
   - Ensure "Copy items if needed" is checked
   - Add to target: `POPESM`

3. **Configure SceneKit**:
   - In Build Settings, ensure SceneKit framework is linked
   - SceneKit is part of iOS SDK, no additional setup needed

4. **Build Settings**:
   - Deployment Target: iOS 15.0
   - Swift Language Version: Swift 5

## Project Structure

```
POP.ESM/
├── Domain/                    # Pure Swift domain models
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
│   ├── GridScene.swift        # SceneKit scene
│   └── CameraController.swift
├── Views/
│   ├── IntroView.swift
│   ├── DataIngestionView.swift
│   ├── BuildView.swift
│   └── ExecutionView.swift
├── AppState.swift
├── RootView.swift
├── POPESMApp.swift           # App entry point
├── Info.plist
└── README.md
```

## Key Architecture Points

### Engine Dependencies

- `DomainEngine` - No dependencies (foundation)
- `PermissionEngine` - Requires `DomainEngine`
- `EventIntelligenceEngine` - Requires `DomainEngine`
- `GridScene` - Uses `DomainEngine` models, no direct dependency

### State Flow

```
AppState (ObservableObject)
    ├── domainEngine
    ├── permissionEngine (uses domainEngine)
    ├── eventIntelligenceEngine (uses domainEngine)
    └── Published properties for UI
```

## Testing the Architecture

1. **Domain Layer** - Can be tested independently (no UI imports)
2. **Permission Engine** - Test with mock DomainEngine
3. **Experience Engine** - Test SceneKit rendering separately
4. **Views** - Test SwiftUI views with mock AppState

## Next Steps (Phase 2)

- Backend integration
- Real-time updates
- Payment processing
- Ticket scanning implementation
- Analytics data collection
- ML-based recommendations


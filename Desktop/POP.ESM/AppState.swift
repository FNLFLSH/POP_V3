//
//  AppState.swift
//  POP.ESM
//
//  Global application state
//

import SwiftUI
import Combine

class AppState: ObservableObject {
    @Published var currentPhase: AppPhase = .intro
    @Published var currentEvent: Event?
    @Published var currentUser: User?
    
    // Engines
    let domainEngine: DomainEngine
    let permissionEngine: PermissionEngine
    let eventIntelligenceEngine: EventIntelligenceEngine
    
    init() {
        // Initialize engines with dependencies
        domainEngine = DomainEngine()
        permissionEngine = PermissionEngine(domainEngine: domainEngine)
        eventIntelligenceEngine = EventIntelligenceEngine(domainEngine: domainEngine)
    }
}

enum AppPhase {
    case intro
    case dataIngestion
    case build
    case execution
}


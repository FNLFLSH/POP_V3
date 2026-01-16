//
//  POPESMApp.swift
//  POP.ESM
//
//  Main app entry point
//

import SwiftUI

@main
struct POPESMApp: App {
    @StateObject private var appState = AppState()
    
    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(appState)
        }
    }
}


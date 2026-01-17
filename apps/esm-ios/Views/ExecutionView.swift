//
//  ExecutionView.swift
//  POP.ESM
//
//  Execution phase - permission-filtered view
//

import SwiftUI
import SceneKit

struct ExecutionView: View {
    @EnvironmentObject var appState: AppState
    @State private var gridScene: GridScene?
    
    var body: some View {
        ZStack {
            if let scene = gridScene {
                SceneKitView(scene: scene)
                    .ignoresSafeArea()
            } else {
                Color.black
                    .ignoresSafeArea()
            }
        }
        .onAppear {
            setupScene()
        }
    }
    
    private func setupScene() {
        guard let event = appState.currentEvent,
              let user = appState.currentUser else {
            return
        }
        
        let scene = GridScene()
        
        // Get permission-filtered view
        let visibilityRules = appState.permissionEngine.resolveVisibilityRules(for: user, in: event)
        
        // Apply camera bounds
        if let bounds = visibilityRules.cameraBounds {
            scene.updateCameraBounds(bounds)
        }
        
        // Apply fog
        scene.applyFog(enabled: visibilityRules.fogEnabled)
        
        // Add zones with visibility
        for zone in event.zones {
            let visible = visibilityRules.visibleZones.contains(zone.id)
            let greyed = visibilityRules.greyedZones.contains(zone.id)
            scene.addZone(zone, visible: visible, greyed: greyed)
        }
        
        // Add assets with visibility
        for asset in event.assets {
            let visible = visibilityRules.visibleAssets.contains(asset.id)
            scene.addAsset(asset, visible: visible)
        }
        
        gridScene = scene
    }
}


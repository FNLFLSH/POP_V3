//
//  BuildView.swift
//  POP.ESM
//
//  Build phase - drag assets onto grid
//

import SwiftUI
import SceneKit

struct BuildView: View {
    @EnvironmentObject var appState: AppState
    @State private var gridScene: GridScene?
    @State private var selectedAsset: Asset?
    @State private var showingAssetInventory = true
    
    var body: some View {
        ZStack {
            if let scene = gridScene {
                SceneKitView(scene: scene)
                    .ignoresSafeArea()
            } else {
                Color.black
                    .ignoresSafeArea()
            }
            
            // Asset inventory overlay
            if showingAssetInventory {
                VStack {
                    Spacer()
                    AssetInventoryView(
                        assets: appState.currentEvent?.assets ?? [],
                        onAssetSelected: { asset in
                            selectedAsset = asset
                        }
                    )
                    .padding()
                }
            }
        }
        .onAppear {
            setupScene()
        }
    }
    
    private func setupScene() {
        let scene = GridScene()
        
        // Add zones
        if let event = appState.currentEvent {
            for zone in event.zones {
                scene.addZone(zone, visible: true, greyed: false)
            }
            
            // Add assets
            for asset in event.assets {
                scene.addAsset(asset, visible: true)
            }
        }
        
        // Setup callbacks
        scene.onAssetTapped = { assetId in
            if let asset = appState.currentEvent?.assets.first(where: { $0.id == assetId }) {
                selectedAsset = asset
            }
        }
        
        scene.onGridTapped = { position in
            if let asset = selectedAsset {
                var updatedAsset = asset
                updatedAsset.position = position
                appState.domainEngine.updateAsset(updatedAsset)
                scene.updateAsset(updatedAsset, visible: true)
            }
        }
        
        gridScene = scene
    }
}

struct SceneKitView: UIViewRepresentable {
    let scene: GridScene
    
    func makeUIView(context: Context) -> SCNView {
        let scnView = SCNView()
        scnView.scene = scene
        scnView.allowsCameraControl = false
        scnView.backgroundColor = .black
        
        // Gesture recognizers
        let panGesture = UIPanGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.handlePan(_:)))
        scnView.addGestureRecognizer(panGesture)
        
        let pinchGesture = UIPinchGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.handlePinch(_:)))
        scnView.addGestureRecognizer(pinchGesture)
        
        let tapGesture = UITapGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.handleTap(_:)))
        scnView.addGestureRecognizer(tapGesture)
        
        context.coordinator.scnView = scnView
        
        return scnView
    }
    
    func updateUIView(_ uiView: SCNView, context: Context) {
        // Update if needed
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(scene: scene)
    }
    
    class Coordinator: NSObject {
        let scene: GridScene
        weak var scnView: SCNView?
        private var lastPanLocation: CGPoint = .zero
        
        init(scene: GridScene) {
            self.scene = scene
        }
        
        @objc func handlePan(_ gesture: UIPanGestureRecognizer) {
            let translation = gesture.translation(in: gesture.view)
            let velocity = gesture.velocity(in: gesture.view)
            
            if gesture.state == .began {
                lastPanLocation = gesture.location(in: gesture.view)
            }
            
            scene.handlePan(translation: translation, velocity: velocity)
        }
        
        @objc func handlePinch(_ gesture: UIPinchGestureRecognizer) {
            if gesture.state == .changed {
                scene.handlePinch(scale: gesture.scale)
                gesture.scale = 1.0
            }
        }
        
        @objc func handleTap(_ gesture: UITapGestureRecognizer) {
            guard let scnView = scnView else { return }
            let location = gesture.location(in: scnView)
            scene.handleTap(at: location, in: scnView)
        }
    }
}

struct AssetInventoryView: View {
    let assets: [Asset]
    let onAssetSelected: (Asset) -> Void
    @State private var selectedAssetId: UUID?
    
    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 16) {
                ForEach(assets) { asset in
                    AssetCard(
                        asset: asset,
                        isSelected: selectedAssetId == asset.id
                    )
                    .onTapGesture {
                        selectedAssetId = asset.id
                        onAssetSelected(asset)
                    }
                }
            }
            .padding()
        }
        .background(Color.black.opacity(0.8))
        .cornerRadius(16)
    }
}

struct AssetCard: View {
    let asset: Asset
    let isSelected: Bool
    
    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: iconForAssetType(asset.type))
                .font(.system(size: 32))
                .foregroundColor(.white)
            
            Text(asset.name)
                .font(.caption)
                .foregroundColor(.white)
        }
        .frame(width: 80, height: 80)
        .background(isSelected ? Color.blue : Color.gray.opacity(0.3))
        .cornerRadius(12)
    }
    
    private func iconForAssetType(_ type: AssetType) -> String {
        switch type {
        case .stage:
            return "music.note"
        case .bar:
            return "cup.and.saucer"
        case .vendorBooth:
            return "storefront"
        case .entryGate:
            return "door.left.hand.open"
        case .restroom:
            return "figure.walk"
        case .seating:
            return "chair"
        default:
            return "square"
        }
    }
}


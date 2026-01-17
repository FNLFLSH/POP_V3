//
//  GridScene.swift
//  POP.ESM
//
//  Experience Engine - SceneKit grid rendering
//

import SceneKit
import SwiftUI

class GridScene: SCNScene {
    private var gridNode: SCNNode?
    private var cameraNode: SCNNode?
    private var cameraController: CameraController?
    
    var onAssetTapped: ((UUID) -> Void)?
    var onGridTapped: ((GridPosition) -> Void)?
    
    override init() {
        super.init()
        setupScene()
    }
    
    required init?(coder: NSCoder) {
        super.init(coder: coder)
        setupScene()
    }
    
    private func setupScene() {
        // Lighting
        let ambientLight = SCNLight()
        ambientLight.type = .ambient
        ambientLight.intensity = 500
        let ambientNode = SCNNode()
        ambientNode.light = ambientLight
        rootNode.addChildNode(ambientNode)
        
        let directionalLight = SCNLight()
        directionalLight.type = .directional
        directionalLight.intensity = 1000
        directionalLight.castsShadow = true
        let directionalNode = SCNNode()
        directionalNode.light = directionalLight
        directionalNode.position = SCNVector3(x: 0, y: 20, z: 10)
        directionalNode.look(at: SCNVector3Zero)
        rootNode.addChildNode(directionalNode)
        
        // Camera setup
        setupCamera()
        
        // Grid
        createInfiniteGrid()
    }
    
    private func setupCamera() {
        cameraNode = SCNNode()
        let camera = SCNCamera()
        camera.fieldOfView = 60
        cameraNode?.camera = camera
        cameraNode?.position = SCNVector3(x: 0, y: 15, z: 15)
        cameraNode?.look(at: SCNVector3Zero)
        rootNode.addChildNode(cameraNode!)
        
        cameraController = CameraController(cameraNode: cameraNode!)
    }
    
    private func createInfiniteGrid() {
        let gridGeometry = createGridGeometry(size: 100, divisions: 20)
        let gridMaterial = SCNMaterial()
        gridMaterial.diffuse.contents = UIColor.systemGray.withAlphaComponent(0.3)
        gridMaterial.emission.contents = UIColor.systemBlue.withAlphaComponent(0.1)
        gridGeometry.materials = [gridMaterial]
        
        gridNode = SCNNode(geometry: gridGeometry)
        gridNode?.position = SCNVector3(x: 0, y: 0, z: 0)
        rootNode.addChildNode(gridNode!)
    }
    
    private func createGridGeometry(size: Float, divisions: Int) -> SCNGeometry {
        let gridSize = size
        let gridDivisions = divisions
        
        var vertices: [SCNVector3] = []
        var indices: [Int32] = []
        
        let step = gridSize / Float(gridDivisions)
        let halfSize = gridSize / 2.0
        
        // Create grid lines
        for i in 0...gridDivisions {
            let pos = -halfSize + Float(i) * step
            
            // Vertical lines
            vertices.append(SCNVector3(pos, 0, -halfSize))
            vertices.append(SCNVector3(pos, 0, halfSize))
            
            // Horizontal lines
            vertices.append(SCNVector3(-halfSize, 0, pos))
            vertices.append(SCNVector3(halfSize, 0, pos))
        }
        
        // Create indices for lines
        for i in 0..<vertices.count {
            indices.append(Int32(i))
        }
        
        let vertexSource = SCNGeometrySource(vertices: vertices)
        let indexData = Data(bytes: indices, count: indices.count * MemoryLayout<Int32>.size)
        let element = SCNGeometryElement(data: indexData, primitiveType: .line, primitiveCount: indices.count / 2, bytesPerIndex: MemoryLayout<Int32>.size)
        
        return SCNGeometry(sources: [vertexSource], elements: [element])
    }
    
    // MARK: - Public Methods
    
    func updateCameraBounds(_ bounds: CameraBounds?) {
        cameraController?.setBounds(bounds)
    }
    
    func addAsset(_ asset: Asset, visible: Bool = true) {
        let assetNode = createAssetNode(asset)
        assetNode.name = asset.id.uuidString
        
        if !visible {
            assetNode.opacity = 0.3
        }
        
        rootNode.addChildNode(assetNode)
    }
    
    func updateAsset(_ asset: Asset, visible: Bool = true) {
        if let existingNode = rootNode.childNode(withName: asset.id.uuidString, recursively: true) {
            existingNode.position = SCNVector3(asset.position.x, asset.position.y, asset.position.z)
            existingNode.eulerAngles.y = asset.position.rotation
            existingNode.opacity = visible ? 1.0 : 0.3
        }
    }
    
    func removeAsset(_ assetId: UUID) {
        if let node = rootNode.childNode(withName: assetId.uuidString, recursively: true) {
            node.removeFromParentNode()
        }
    }
    
    func addZone(_ zone: Zone, visible: Bool = true, greyed: Bool = false) {
        let zoneNode = createZoneNode(zone)
        zoneNode.name = zone.id.uuidString
        
        if greyed {
            zoneNode.opacity = 0.2
        } else if !visible {
            zoneNode.opacity = 0.0
        }
        
        rootNode.addChildNode(zoneNode)
    }
    
    func updateZoneVisibility(_ zoneId: UUID, visible: Bool, greyed: Bool = false) {
        if let zoneNode = rootNode.childNode(withName: zoneId.uuidString, recursively: true) {
            if greyed {
                zoneNode.opacity = 0.2
            } else if visible {
                zoneNode.opacity = 0.5
            } else {
                zoneNode.opacity = 0.0
            }
        }
    }
    
    func applyFog(enabled: Bool) {
        // SceneKit fog effect
        if enabled {
            fogStartDistance = 20
            fogEndDistance = 50
            fogColor = UIColor.black
        } else {
            fogStartDistance = 0
            fogEndDistance = 0
        }
    }
    
    func handlePan(translation: CGPoint, velocity: CGPoint) {
        cameraController?.handlePan(translation: translation, velocity: velocity)
    }
    
    func handlePinch(scale: CGFloat) {
        cameraController?.handlePinch(scale: scale)
    }
    
    func handleTap(at point: CGPoint, in view: SCNView) {
        let hitResults = view.hitTest(point, options: nil)
        if let hit = hitResults.first {
            if let nodeName = hit.node.name, let assetId = UUID(uuidString: nodeName) {
                onAssetTapped?(assetId)
            } else {
                // Grid tap
                let worldPosition = hit.worldCoordinates
                let gridPosition = GridPosition(x: worldPosition.x, y: worldPosition.y, z: worldPosition.z)
                onGridTapped?(gridPosition)
            }
        }
    }
    
    // MARK: - Private Helpers
    
    private func createAssetNode(_ asset: Asset) -> SCNNode {
        let geometry: SCNGeometry
        
        switch asset.type {
        case .stage:
            geometry = SCNBox(width: 4, height: 0.5, length: 6, chamferRadius: 0.1)
        case .bar:
            geometry = SCNBox(width: 2, height: 1, length: 3, chamferRadius: 0.1)
        case .vendorBooth:
            geometry = SCNBox(width: 2, height: 1.5, length: 2, chamferRadius: 0.1)
        case .entryGate:
            geometry = SCNBox(width: 3, height: 2, length: 0.5, chamferRadius: 0.1)
        case .restroom:
            geometry = SCNBox(width: 2, height: 2, length: 2, chamferRadius: 0.1)
        case .seating:
            geometry = SCNBox(width: 5, height: 0.3, length: 5, chamferRadius: 0.1)
        default:
            geometry = SCNBox(width: 1, height: 1, length: 1, chamferRadius: 0.1)
        }
        
        let material = SCNMaterial()
        material.diffuse.contents = colorForAssetType(asset.type)
        geometry.materials = [material]
        
        let node = SCNNode(geometry: geometry)
        node.position = SCNVector3(asset.position.x, asset.position.y, asset.position.z)
        node.eulerAngles.y = asset.position.rotation
        
        return node
    }
    
    private func createZoneNode(_ zone: Zone) -> SCNNode {
        let width = zone.bounds.maxX - zone.bounds.minX
        let length = zone.bounds.maxZ - zone.bounds.minZ
        let centerX = (zone.bounds.minX + zone.bounds.maxX) / 2
        let centerZ = (zone.bounds.minZ + zone.bounds.maxZ) / 2
        
        let geometry = SCNPlane(width: CGFloat(width), height: CGFloat(length))
        geometry.materials.first?.diffuse.contents = UIColor.systemBlue.withAlphaComponent(0.2)
        
        let node = SCNNode(geometry: geometry)
        node.position = SCNVector3(centerX, 0.01, centerZ)
        node.eulerAngles.x = -Float.pi / 2
        
        return node
    }
    
    private func colorForAssetType(_ type: AssetType) -> UIColor {
        switch type {
        case .stage:
            return .systemPurple
        case .bar:
            return .systemOrange
        case .vendorBooth:
            return .systemGreen
        case .entryGate:
            return .systemRed
        case .restroom:
            return .systemBlue
        case .seating:
            return .systemGray
        default:
            return .systemYellow
        }
    }
}


//
//  CameraController.swift
//  POP.ESM
//
//  Camera control for birds-eye view
//

import SceneKit

class CameraController {
    private weak var cameraNode: SCNNode?
    private var bounds: CameraBounds?
    private var currentZoom: Float = 15.0
    private var minZoom: Float = 5.0
    private var maxZoom: Float = 50.0
    private var currentPosition: SCNVector3
    
    init(cameraNode: SCNNode) {
        self.cameraNode = cameraNode
        self.currentPosition = cameraNode.position
    }
    
    func setBounds(_ bounds: CameraBounds?) {
        self.bounds = bounds
        if let bounds = bounds {
            minZoom = bounds.minZoom
            maxZoom = bounds.maxZoom
        }
    }
    
    func handlePan(translation: CGPoint, velocity: CGPoint) {
        guard let cameraNode = cameraNode else { return }
        
        let panSensitivity: Float = 0.01
        let deltaX = Float(translation.x) * panSensitivity
        let deltaZ = Float(translation.y) * panSensitivity
        
        var newPosition = currentPosition
        newPosition.x -= deltaX
        newPosition.z -= deltaZ
        
        // Apply bounds if set
        if let bounds = bounds {
            newPosition.x = max(bounds.minX, min(bounds.maxX, newPosition.x))
            newPosition.z = max(bounds.minZ, min(bounds.maxZ, newPosition.z))
        }
        
        currentPosition = newPosition
        cameraNode.position = newPosition
    }
    
    func handlePinch(scale: CGFloat) {
        guard let cameraNode = cameraNode else { return }
        
        let zoomSensitivity: Float = 0.5
        let zoomDelta = Float(1.0 - scale) * zoomSensitivity
        
        var newZoom = currentZoom + zoomDelta
        newZoom = max(minZoom, min(maxZoom, newZoom))
        
        currentZoom = newZoom
        
        // Adjust camera height based on zoom
        var newPosition = currentPosition
        newPosition.y = newZoom
        cameraNode.position = newPosition
    }
    
    func focusOnPosition(_ position: GridPosition) {
        guard let cameraNode = cameraNode else { return }
        
        let targetPosition = SCNVector3(position.x, currentZoom, position.z + 5)
        currentPosition = targetPosition
        
        SCNTransaction.begin()
        SCNTransaction.animationDuration = 0.5
        cameraNode.position = targetPosition
        cameraNode.look(at: SCNVector3(position.x, 0, position.z))
        SCNTransaction.commit()
    }
    
    func resetToDefault() {
        guard let cameraNode = cameraNode else { return }
        
        currentPosition = SCNVector3(x: 0, y: 15, z: 15)
        currentZoom = 15.0
        
        SCNTransaction.begin()
        SCNTransaction.animationDuration = 1.0
        cameraNode.position = currentPosition
        cameraNode.look(at: SCNVector3Zero)
        SCNTransaction.commit()
    }
}


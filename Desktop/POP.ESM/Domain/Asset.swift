//
//  Asset.swift
//  POP.ESM
//
//  Core Asset model - Domain Engine
//

import Foundation

struct Asset: Identifiable, Codable {
    let id: UUID
    var name: String
    var type: AssetType
    var position: GridPosition
    var state: AssetState
    var assignedRole: UUID? // Role ID
    var metadata: AssetMetadata
    var createdAt: Date
    var updatedAt: Date
    
    init(
        id: UUID = UUID(),
        name: String,
        type: AssetType,
        position: GridPosition,
        state: AssetState = .idle,
        assignedRole: UUID? = nil,
        metadata: AssetMetadata = AssetMetadata(),
        createdAt: Date = Date(),
        updatedAt: Date = Date()
    ) {
        self.id = id
        self.name = name
        self.type = type
        self.position = position
        self.state = state
        self.assignedRole = assignedRole
        self.metadata = metadata
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

enum AssetType: String, Codable, CaseIterable {
    case stage
    case bar
    case vendorBooth
    case entryGate
    case restroom
    case seating
    case foodTruck
    case securityPost
    case firstAid
    case custom
}

enum AssetState: String, Codable {
    case idle
    case active
    case busy
    case maintenance
    case disabled
}

struct GridPosition: Codable {
    var x: Float
    var y: Float
    var z: Float
    var rotation: Float
    
    init(x: Float = 0, y: Float = 0, z: Float = 0, rotation: Float = 0) {
        self.x = x
        self.y = y
        self.z = z
        self.rotation = rotation
    }
}

struct AssetMetadata: Codable {
    var capacity: Int?
    var inventory: [String: Int]?
    var schedule: [TimeSlot]?
    var customProperties: [String: String]
    
    init(
        capacity: Int? = nil,
        inventory: [String: Int]? = nil,
        schedule: [TimeSlot]? = nil,
        customProperties: [String: String] = [:]
    ) {
        self.capacity = capacity
        self.inventory = inventory
        self.schedule = schedule
        self.customProperties = customProperties
    }
}


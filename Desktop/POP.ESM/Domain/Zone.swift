//
//  Zone.swift
//  POP.ESM
//
//  Core Zone model - Domain Engine
//

import Foundation

struct Zone: Identifiable, Codable {
    let id: UUID
    var name: String
    var type: ZoneType
    var bounds: ZoneBounds
    var assets: [UUID] // Asset IDs within this zone
    var permissions: [UUID] // Permission IDs
    var metadata: ZoneMetadata
    var createdAt: Date
    
    init(
        id: UUID = UUID(),
        name: String,
        type: ZoneType,
        bounds: ZoneBounds,
        assets: [UUID] = [],
        permissions: [UUID] = [],
        metadata: ZoneMetadata = ZoneMetadata(),
        createdAt: Date = Date()
    ) {
        self.id = id
        self.name = name
        self.type = type
        self.bounds = bounds
        self.assets = assets
        self.permissions = permissions
        self.metadata = metadata
        self.createdAt = createdAt
    }
}

enum ZoneType: String, Codable, CaseIterable {
    case entry
    case bar
    case stage
    case backstage
    case vendor
    case seating
    case restroom
    case security
    case firstAid
    case general
    case custom
}

struct ZoneBounds: Codable {
    var minX: Float
    var maxX: Float
    var minZ: Float
    var maxZ: Float
    var height: Float
    
    init(
        minX: Float,
        maxX: Float,
        minZ: Float,
        maxZ: Float,
        height: Float = 1.0
    ) {
        self.minX = minX
        self.maxX = maxX
        self.minZ = minZ
        self.maxZ = maxZ
        self.height = height
    }
}

struct ZoneMetadata: Codable {
    var capacity: Int?
    var description: String?
    var customProperties: [String: String]
    
    init(
        capacity: Int? = nil,
        description: String? = nil,
        customProperties: [String: String] = [:]
    ) {
        self.capacity = capacity
        self.description = description
        self.customProperties = customProperties
    }
}


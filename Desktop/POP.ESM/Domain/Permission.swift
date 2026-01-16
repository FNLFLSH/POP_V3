//
//  Permission.swift
//  POP.ESM
//
//  Core Permission model - Domain Engine
//

import Foundation

struct Permission: Identifiable, Codable {
    let id: UUID
    var dimension: PermissionDimension
    var scope: PermissionScope
    var target: PermissionTarget
    var granted: Bool
    
    init(
        id: UUID = UUID(),
        dimension: PermissionDimension,
        scope: PermissionScope,
        target: PermissionTarget,
        granted: Bool = true
    ) {
        self.id = id
        self.dimension = dimension
        self.scope = scope
        self.target = target
        self.granted = granted
    }
}

enum PermissionDimension: String, Codable {
    case view
    case interact
    case analyze
    case admin
}

enum PermissionScope: String, Codable {
    case all
    case zone
    case asset
    case role
    case event
}

enum PermissionTarget: Codable {
    case zone(UUID)
    case asset(UUID)
    case role(UUID)
    case event(UUID)
    case all
}


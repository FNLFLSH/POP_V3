//
//  Role.swift
//  POP.ESM
//
//  Core Role model - Domain Engine
//

import Foundation

struct Role: Identifiable, Codable {
    let id: UUID
    var name: String
    var type: RoleType
    var capabilities: [Capability]
    var visibilityRules: VisibilityRules
    var assignedAssets: [UUID] // Asset IDs
    var assignedUsers: [UUID] // User IDs
    
    init(
        id: UUID = UUID(),
        name: String,
        type: RoleType,
        capabilities: [Capability] = [],
        visibilityRules: VisibilityRules = VisibilityRules(),
        assignedAssets: [UUID] = [],
        assignedUsers: [UUID] = []
    ) {
        self.id = id
        self.name = name
        self.type = type
        self.capabilities = capabilities
        self.visibilityRules = visibilityRules
        self.assignedAssets = assignedAssets
        self.assignedUsers = assignedUsers
    }
}

enum RoleType: String, Codable, CaseIterable {
    case host
    case ticketScanner
    case bartender
    case stageManager
    case vendor
    case security
    case attendee
    case custom
}

enum Capability: String, Codable {
    case viewFullGrid
    case assignRoles
    case viewAnalytics
    case configureTickets
    case configureVendors
    case scanTickets
    case viewScanHistory
    case viewRevenue
    case trackInventory
    case accessPOS
    case sendAlerts
    case manageSchedule
    case manageArtistQueue
    case processPayments
    case viewSalesAnalytics
    case interactWithAsset
    case viewZone
    case editZone
}

struct VisibilityRules: Codable {
    var visibleZones: [UUID] // Zone IDs
    var visibleAssets: [UUID] // Asset IDs
    var cameraBounds: CameraBounds?
    var fogEnabled: Bool
    var greyedZones: [UUID] // Zones visible but greyed
    
    init(
        visibleZones: [UUID] = [],
        visibleAssets: [UUID] = [],
        cameraBounds: CameraBounds? = nil,
        fogEnabled: Bool = false,
        greyedZones: [UUID] = []
    ) {
        self.visibleZones = visibleZones
        self.visibleAssets = visibleAssets
        self.cameraBounds = cameraBounds
        self.fogEnabled = fogEnabled
        self.greyedZones = greyedZones
    }
}

struct CameraBounds: Codable {
    var minX: Float
    var maxX: Float
    var minZ: Float
    var maxZ: Float
    var minZoom: Float
    var maxZoom: Float
}


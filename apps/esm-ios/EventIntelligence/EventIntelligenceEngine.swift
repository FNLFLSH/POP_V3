//
//  EventIntelligenceEngine.swift
//  POP.ESM
//
//  Event Intelligence Engine - Questionnaire to configuration
//

import Foundation

class EventIntelligenceEngine {
    private let domainEngine: DomainEngine
    
    init(domainEngine: DomainEngine) {
        self.domainEngine = domainEngine
    }
    
    // MARK: - Questionnaire Input
    
    struct QuestionnaireInput: Codable {
        var eventType: EventType
        var expectedAttendance: Int
        var hasAlcohol: Bool
        var hasStage: Bool
        var hasVendors: Bool
        var duration: TimeInterval
        var schedule: EventSchedule
    }
    
    // MARK: - Configuration Output
    
    struct SystemConfiguration: Codable {
        var requiredRoles: [RoleType]
        var requiredAssets: [AssetType]
        var defaultLayout: LayoutTemplate
        var riskFlags: [RiskFlag]
    }
    
    enum LayoutTemplate: String, Codable {
        case concert
        case conference
        case festival
        case corporate
        case compact
    }
    
    enum RiskFlag: String, Codable {
        case highCrowd
        case lowStaffing
        case alcoholService
        case multipleStages
        case outdoorVenue
    }
    
    // MARK: - Main Processing
    
    func processQuestionnaire(_ input: QuestionnaireInput) -> SystemConfiguration {
        var config = SystemConfiguration(
            requiredRoles: [],
            requiredAssets: [],
            defaultLayout: .compact,
            riskFlags: []
        )
        
        // Determine required roles
        config.requiredRoles = determineRequiredRoles(input)
        
        // Determine required assets
        config.requiredAssets = determineRequiredAssets(input)
        
        // Determine layout template
        config.defaultLayout = determineLayoutTemplate(input)
        
        // Identify risk flags
        config.riskFlags = identifyRiskFlags(input)
        
        return config
    }
    
    func generateEventFromConfiguration(_ config: SystemConfiguration, name: String, input: QuestionnaireInput) -> Event {
        // Create base event
        let event = Event(
            name: name,
            type: input.eventType,
            expectedAttendance: input.expectedAttendance,
            duration: input.duration,
            schedule: input.schedule
        )
        
        // Generate roles
        var roles: [Role] = []
        for roleType in config.requiredRoles {
            let role = createRoleForType(roleType)
            roles.append(role)
            domainEngine.createRole(role)
        }
        
        // Generate assets
        var assets: [Asset] = []
        for assetType in config.requiredAssets {
            let asset = createAssetForType(assetType, layout: config.defaultLayout)
            assets.append(asset)
            domainEngine.addAsset(asset)
        }
        
        // Generate zones
        let zones = generateZonesForLayout(config.defaultLayout, assets: assets)
        for zone in zones {
            domainEngine.createZone(zone)
        }
        
        // Create event with generated components
        var finalEvent = event
        finalEvent.roles = roles
        finalEvent.assets = assets
        finalEvent.zones = zones
        
        return finalEvent
    }
    
    // MARK: - Private Helpers
    
    private func determineRequiredRoles(_ input: QuestionnaireInput) -> [RoleType] {
        var roles: [RoleType] = [.host] // Always need host
        
        if input.hasStage {
            roles.append(.stageManager)
        }
        
        if input.hasVendors {
            roles.append(.vendor)
        }
        
        if input.hasAlcohol {
            roles.append(.bartender)
        }
        
        // Always need ticket scanner for entry
        roles.append(.ticketScanner)
        
        // Add security for large events
        if input.expectedAttendance > 500 {
            roles.append(.security)
        }
        
        return roles
    }
    
    private func determineRequiredAssets(_ input: QuestionnaireInput) -> [AssetType] {
        var assets: [AssetType] = [.entryGate] // Always need entry
        
        if input.hasStage {
            assets.append(.stage)
        }
        
        if input.hasAlcohol {
            assets.append(.bar)
        }
        
        if input.hasVendors {
            assets.append(.vendorBooth)
        }
        
        // Add restrooms
        let restroomCount = max(1, input.expectedAttendance / 200)
        for _ in 0..<restroomCount {
            assets.append(.restroom)
        }
        
        // Add seating for conferences
        if input.eventType == .conference {
            assets.append(.seating)
        }
        
        return assets
    }
    
    private func determineLayoutTemplate(_ input: QuestionnaireInput) -> LayoutTemplate {
        switch input.eventType {
        case .concert:
            return .concert
        case .conference:
            return .conference
        case .festival:
            return .festival
        case .corporate:
            return .corporate
        default:
            return .compact
        }
    }
    
    private func identifyRiskFlags(_ input: QuestionnaireInput) -> [RiskFlag] {
        var flags: [RiskFlag] = []
        
        if input.expectedAttendance > 1000 {
            flags.append(.highCrowd)
        }
        
        if input.hasAlcohol {
            flags.append(.alcoholService)
        }
        
        if input.hasStage && input.expectedAttendance > 500 {
            flags.append(.multipleStages)
        }
        
        return flags
    }
    
    private func createRoleForType(_ type: RoleType) -> Role {
        let capabilities: [Capability]
        let visibilityRules: VisibilityRules
        
        switch type {
        case .host:
            capabilities = [.viewFullGrid, .assignRoles, .viewAnalytics, .configureTickets, .configureVendors]
            visibilityRules = VisibilityRules(
                visibleZones: [],
                visibleAssets: [],
                cameraBounds: nil,
                fogEnabled: false,
                greyedZones: []
            )
        case .ticketScanner:
            capabilities = [.scanTickets, .viewScanHistory, .viewRevenue]
            visibilityRules = VisibilityRules(
                visibleZones: [],
                visibleAssets: [],
                cameraBounds: CameraBounds(minX: -10, maxX: 10, minZ: -10, maxZ: 10, minZoom: 5, maxZoom: 20),
                fogEnabled: true,
                greyedZones: []
            )
        case .bartender:
            capabilities = [.trackInventory, .accessPOS, .sendAlerts]
            visibilityRules = VisibilityRules(
                visibleZones: [],
                visibleAssets: [],
                cameraBounds: nil,
                fogEnabled: true,
                greyedZones: []
            )
        case .stageManager:
            capabilities = [.manageSchedule, .manageArtistQueue]
            visibilityRules = VisibilityRules(
                visibleZones: [],
                visibleAssets: [],
                cameraBounds: nil,
                fogEnabled: true,
                greyedZones: []
            )
        case .vendor:
            capabilities = [.processPayments, .viewSalesAnalytics]
            visibilityRules = VisibilityRules(
                visibleZones: [],
                visibleAssets: [],
                cameraBounds: nil,
                fogEnabled: true,
                greyedZones: []
            )
        default:
            capabilities = []
            visibilityRules = VisibilityRules()
        }
        
        return Role(
            name: type.rawValue.capitalized,
            type: type,
            capabilities: capabilities,
            visibilityRules: visibilityRules
        )
    }
    
    private func createAssetForType(_ type: AssetType, layout: LayoutTemplate) -> Asset {
        let position = calculateDefaultPosition(for: type, layout: layout)
        
        return Asset(
            name: type.rawValue.capitalized,
            type: type,
            position: position,
            state: .idle
        )
    }
    
    private func calculateDefaultPosition(for type: AssetType, layout: LayoutTemplate) -> GridPosition {
        // Simple grid positioning based on type and layout
        switch type {
        case .entryGate:
            return GridPosition(x: 0, y: 0, z: -10, rotation: 0)
        case .stage:
            return GridPosition(x: 0, y: 0, z: 0, rotation: 0)
        case .bar:
            return GridPosition(x: -5, y: 0, z: 5, rotation: 0)
        case .vendorBooth:
            return GridPosition(x: 5, y: 0, z: 5, rotation: 0)
        case .restroom:
            return GridPosition(x: 8, y: 0, z: -5, rotation: 0)
        case .seating:
            return GridPosition(x: 0, y: 0, z: -5, rotation: 0)
        default:
            return GridPosition(x: Float.random(in: -10...10), y: 0, z: Float.random(in: -10...10), rotation: 0)
        }
    }
    
    private func generateZonesForLayout(_ layout: LayoutTemplate, assets: [Asset]) -> [Zone] {
        var zones: [Zone] = []
        
        // Create zones based on assets
        for asset in assets {
            let zoneType: ZoneType
            switch asset.type {
            case .entryGate:
                zoneType = .entry
            case .bar:
                zoneType = .bar
            case .stage:
                zoneType = .stage
            case .vendorBooth:
                zoneType = .vendor
            case .restroom:
                zoneType = .restroom
            default:
                zoneType = .general
            }
            
            let zone = Zone(
                name: "\(asset.name) Zone",
                type: zoneType,
                bounds: ZoneBounds(
                    minX: asset.position.x - 2,
                    maxX: asset.position.x + 2,
                    minZ: asset.position.z - 2,
                    maxZ: asset.position.z + 2
                ),
                assets: [asset.id]
            )
            
            zones.append(zone)
        }
        
        return zones
    }
}


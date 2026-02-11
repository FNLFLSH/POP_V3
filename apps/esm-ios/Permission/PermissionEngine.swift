//
//  PermissionEngine.swift
//  POP.ESM
//
//  Permission Engine - Controls visibility and interaction
//

import Foundation

class PermissionEngine {
    private let domainEngine: DomainEngine
    
    init(domainEngine: DomainEngine) {
        self.domainEngine = domainEngine
    }
    
    // MARK: - Permission Resolution
    
    func resolveVisibilityRules(for user: User, in event: Event) -> VisibilityRules {
        var combinedRules = VisibilityRules()
        
        // Collect rules from all assigned roles
        for roleId in user.assignedRoles {
            if let role = domainEngine.getRole(id: roleId) {
                combinedRules = mergeVisibilityRules(combinedRules, role.visibilityRules)
            }
        }
        
        // Apply direct permissions
        for permission in user.permissions {
            if permission.dimension == .view && permission.granted {
                combinedRules = applyPermission(combinedRules, permission, event: event)
            }
        }
        
        return combinedRules
    }
    
    func canUserViewZone(user: User, zoneId: UUID, in event: Event) -> Bool {
        let rules = resolveVisibilityRules(for: user, in: event)
        return rules.visibleZones.contains(zoneId)
    }
    
    func canUserViewAsset(user: User, assetId: UUID, in event: Event) -> Bool {
        let rules = resolveVisibilityRules(for: user, in: event)
        return rules.visibleAssets.contains(assetId)
    }
    
    func canUserInteractWithAsset(user: User, assetId: UUID, in event: Event) -> Bool {
        // Check if user has interact capability
        for roleId in user.assignedRoles {
            if let role = domainEngine.getRole(id: roleId) {
                if role.capabilities.contains(.interactWithAsset) {
                    // Check if asset is in visible assets
                    if canUserViewAsset(user: user, assetId: assetId, in: event) {
                        return true
                    }
                }
            }
        }
        return false
    }
    
    func getCameraBounds(for user: User, in event: Event) -> CameraBounds? {
        let rules = resolveVisibilityRules(for: user, in: event)
        return rules.cameraBounds
    }
    
    func getGreyedZones(for user: User, in event: Event) -> [UUID] {
        let rules = resolveVisibilityRules(for: user, in: event)
        return rules.greyedZones
    }
    
    func shouldShowFog(for user: User, in event: Event) -> Bool {
        let rules = resolveVisibilityRules(for: user, in: event)
        return rules.fogEnabled
    }
    
    // MARK: - Private Helpers
    
    private func mergeVisibilityRules(_ rules1: VisibilityRules, _ rules2: VisibilityRules) -> VisibilityRules {
        var merged = VisibilityRules()
        merged.visibleZones = Array(Set(rules1.visibleZones + rules2.visibleZones))
        merged.visibleAssets = Array(Set(rules1.visibleAssets + rules2.visibleAssets))
        merged.greyedZones = Array(Set(rules1.greyedZones + rules2.greyedZones))
        merged.fogEnabled = rules1.fogEnabled || rules2.fogEnabled
        merged.cameraBounds = rules1.cameraBounds ?? rules2.cameraBounds
        return merged
    }
    
    private func applyPermission(_ rules: VisibilityRules, _ permission: Permission, event: Event) -> VisibilityRules {
        var updated = rules
        
        switch permission.target {
        case .zone(let zoneId):
            if !updated.visibleZones.contains(zoneId) {
                updated.visibleZones.append(zoneId)
            }
        case .asset(let assetId):
            if !updated.visibleAssets.contains(assetId) {
                updated.visibleAssets.append(assetId)
            }
        case .all:
            // Add all zones and assets
            updated.visibleZones = event.zones.map { $0.id }
            updated.visibleAssets = event.assets.map { $0.id }
        default:
            break
        }
        
        return updated
    }
}


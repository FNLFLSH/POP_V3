//
//  DomainEngine.swift
//  POP.ESM
//
//  Domain Engine - UI-agnostic business logic
//

import Foundation

class DomainEngine {
    // Event management
    private var events: [UUID: Event] = [:]
    private var currentEventId: UUID?
    
    // Asset management
    private var assets: [UUID: Asset] = [:]
    
    // Role management
    private var roles: [UUID: Role] = [:]
    
    // Zone management
    private var zones: [UUID: Zone] = [:]
    
    // User management
    private var users: [UUID: User] = [:]
    
    // Task management
    private var tasks: [UUID: Task] = [:]
    
    // Analytics
    private var analyticsSnapshots: [UUID: AnalyticsSnapshot] = [:]
    
    // MARK: - Event Operations
    
    func createEvent(_ event: Event) {
        events[event.id] = event
        currentEventId = event.id
    }
    
    func getCurrentEvent() -> Event? {
        guard let eventId = currentEventId else { return nil }
        return events[eventId]
    }
    
    func updateEvent(_ event: Event) {
        var updatedEvent = event
        updatedEvent.updatedAt = Date()
        events[event.id] = updatedEvent
    }
    
    // MARK: - Asset Operations
    
    func addAsset(_ asset: Asset) {
        assets[asset.id] = asset
        if let eventId = currentEventId {
            events[eventId]?.assets.append(asset)
        }
    }
    
    func updateAsset(_ asset: Asset) {
        var updatedAsset = asset
        updatedAsset.updatedAt = Date()
        assets[asset.id] = updatedAsset
        
        // Update in event
        if let eventId = currentEventId,
           let index = events[eventId]?.assets.firstIndex(where: { $0.id == asset.id }) {
            events[eventId]?.assets[index] = updatedAsset
        }
    }
    
    func getAsset(id: UUID) -> Asset? {
        return assets[id]
    }
    
    func getAllAssets() -> [Asset] {
        return Array(assets.values)
    }
    
    func assignRoleToAsset(assetId: UUID, roleId: UUID) {
        guard var asset = assets[assetId] else { return }
        asset.assignedRole = roleId
        updateAsset(asset)
    }
    
    // MARK: - Role Operations
    
    func createRole(_ role: Role) {
        roles[role.id] = role
        if let eventId = currentEventId {
            events[eventId]?.roles.append(role)
        }
    }
    
    func getRole(id: UUID) -> Role? {
        return roles[id]
    }
    
    func getAllRoles() -> [Role] {
        return Array(roles.values)
    }
    
    // MARK: - Zone Operations
    
    func createZone(_ zone: Zone) {
        zones[zone.id] = zone
        if let eventId = currentEventId {
            events[eventId]?.zones.append(zone)
        }
    }
    
    func getZone(id: UUID) -> Zone? {
        return zones[id]
    }
    
    func getAllZones() -> [Zone] {
        return Array(zones.values)
    }
    
    // MARK: - User Operations
    
    func createUser(_ user: User) {
        users[user.id] = user
    }
    
    func getUser(id: UUID) -> User? {
        return users[id]
    }
    
    // MARK: - Task Operations
    
    func createTask(_ task: Task) {
        tasks[task.id] = task
    }
    
    func updateTask(_ task: Task) {
        var updatedTask = task
        updatedTask.updatedAt = Date()
        tasks[task.id] = updatedTask
    }
    
    // MARK: - Analytics
    
    func createAnalyticsSnapshot(_ snapshot: AnalyticsSnapshot) {
        analyticsSnapshots[snapshot.id] = snapshot
    }
    
    func getLatestSnapshot(for eventId: UUID) -> AnalyticsSnapshot? {
        return analyticsSnapshots.values
            .filter { $0.eventId == eventId }
            .sorted { $0.timestamp > $1.timestamp }
            .first
    }
}


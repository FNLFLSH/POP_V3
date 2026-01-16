//
//  AnalyticsSnapshot.swift
//  POP.ESM
//
//  Core AnalyticsSnapshot model - Domain Engine
//

import Foundation

struct AnalyticsSnapshot: Identifiable, Codable {
    let id: UUID
    var eventId: UUID
    var timestamp: Date
    var metrics: EventMetrics
    var zoneMetrics: [UUID: ZoneMetrics] // Zone ID -> Metrics
    var assetMetrics: [UUID: AssetMetrics] // Asset ID -> Metrics
    
    init(
        id: UUID = UUID(),
        eventId: UUID,
        timestamp: Date = Date(),
        metrics: EventMetrics = EventMetrics(),
        zoneMetrics: [UUID: ZoneMetrics] = [:],
        assetMetrics: [UUID: AssetMetrics] = [:]
    ) {
        self.id = id
        self.eventId = eventId
        self.timestamp = timestamp
        self.metrics = metrics
        self.zoneMetrics = zoneMetrics
        self.assetMetrics = assetMetrics
    }
}

struct EventMetrics: Codable {
    var totalAttendance: Int
    var currentAttendance: Int
    var revenue: Double
    var ticketScans: Int
    var peakAttendance: Int
    var peakTime: Date?
    
    init(
        totalAttendance: Int = 0,
        currentAttendance: Int = 0,
        revenue: Double = 0.0,
        ticketScans: Int = 0,
        peakAttendance: Int = 0,
        peakTime: Date? = nil
    ) {
        self.totalAttendance = totalAttendance
        self.currentAttendance = currentAttendance
        self.revenue = revenue
        self.ticketScans = ticketScans
        self.peakAttendance = peakAttendance
        self.peakTime = peakTime
    }
}

struct ZoneMetrics: Codable {
    var currentOccupancy: Int
    var peakOccupancy: Int
    var averageDwellTime: TimeInterval
    var entryCount: Int
    var exitCount: Int
    
    init(
        currentOccupancy: Int = 0,
        peakOccupancy: Int = 0,
        averageDwellTime: TimeInterval = 0,
        entryCount: Int = 0,
        exitCount: Int = 0
    ) {
        self.currentOccupancy = currentOccupancy
        self.peakOccupancy = peakOccupancy
        self.averageDwellTime = averageDwellTime
        self.entryCount = entryCount
        self.exitCount = exitCount
    }
}

struct AssetMetrics: Codable {
    var interactions: Int
    var revenue: Double?
    var inventoryLevel: Int?
    var utilizationRate: Double
    
    init(
        interactions: Int = 0,
        revenue: Double? = nil,
        inventoryLevel: Int? = nil,
        utilizationRate: Double = 0.0
    ) {
        self.interactions = interactions
        self.revenue = revenue
        self.inventoryLevel = inventoryLevel
        self.utilizationRate = utilizationRate
    }
}


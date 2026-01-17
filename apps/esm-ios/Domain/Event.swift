//
//  Event.swift
//  POP.ESM
//
//  Core Event model - Domain Engine
//

import Foundation

struct Event: Identifiable, Codable {
    let id: UUID
    var name: String
    var type: EventType
    var expectedAttendance: Int
    var duration: TimeInterval
    var schedule: EventSchedule
    var zones: [Zone]
    var assets: [Asset]
    var roles: [Role]
    var createdAt: Date
    var updatedAt: Date
    
    init(
        id: UUID = UUID(),
        name: String,
        type: EventType,
        expectedAttendance: Int,
        duration: TimeInterval,
        schedule: EventSchedule,
        zones: [Zone] = [],
        assets: [Asset] = [],
        roles: [Role] = [],
        createdAt: Date = Date(),
        updatedAt: Date = Date()
    ) {
        self.id = id
        self.name = name
        self.type = type
        self.expectedAttendance = expectedAttendance
        self.duration = duration
        self.schedule = schedule
        self.zones = zones
        self.assets = assets
        self.roles = roles
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

enum EventType: String, Codable, CaseIterable {
    case concert
    case conference
    case festival
    case corporate
    case wedding
    case exhibition
    case other
}

struct EventSchedule: Codable {
    var startDate: Date
    var endDate: Date
    var timeSlots: [TimeSlot]
}

struct TimeSlot: Codable {
    var startTime: Date
    var endTime: Date
    var description: String
}


//
//  Task.swift
//  POP.ESM
//
//  Core Task model - Domain Engine
//

import Foundation

struct Task: Identifiable, Codable {
    let id: UUID
    var title: String
    var description: String?
    var assignedTo: UUID? // User ID
    var assignedRole: UUID? // Role ID
    var relatedAsset: UUID? // Asset ID
    var relatedZone: UUID? // Zone ID
    var status: TaskStatus
    var priority: TaskPriority
    var dueDate: Date?
    var createdAt: Date
    var updatedAt: Date
    
    init(
        id: UUID = UUID(),
        title: String,
        description: String? = nil,
        assignedTo: UUID? = nil,
        assignedRole: UUID? = nil,
        relatedAsset: UUID? = nil,
        relatedZone: UUID? = nil,
        status: TaskStatus = .pending,
        priority: TaskPriority = .medium,
        dueDate: Date? = nil,
        createdAt: Date = Date(),
        updatedAt: Date = Date()
    ) {
        self.id = id
        self.title = title
        self.description = description
        self.assignedTo = assignedTo
        self.assignedRole = assignedRole
        self.relatedAsset = relatedAsset
        self.relatedZone = relatedZone
        self.status = status
        self.priority = priority
        self.dueDate = dueDate
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

enum TaskStatus: String, Codable {
    case pending
    case inProgress
    case completed
    case cancelled
}

enum TaskPriority: String, Codable {
    case low
    case medium
    case high
    case critical
}


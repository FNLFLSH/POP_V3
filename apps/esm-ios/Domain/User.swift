//
//  User.swift
//  POP.ESM
//
//  Core User model - Domain Engine
//

import Foundation

struct User: Identifiable, Codable {
    let id: UUID
    var name: String
    var email: String?
    var assignedRoles: [UUID] // Role IDs
    var permissions: [Permission]
    var createdAt: Date
    
    init(
        id: UUID = UUID(),
        name: String,
        email: String? = nil,
        assignedRoles: [UUID] = [],
        permissions: [Permission] = [],
        createdAt: Date = Date()
    ) {
        self.id = id
        self.name = name
        self.email = email
        self.assignedRoles = assignedRoles
        self.permissions = permissions
        self.createdAt = createdAt
    }
}


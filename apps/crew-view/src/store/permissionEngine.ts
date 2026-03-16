import { create } from 'zustand'
import { PermissionCheck, PermissionResult } from '../types/permission'
import { useRoleStore } from './roleStore'
import { useObjectStore } from './objectStore'

export interface PermissionEngineState {
  checkPermission: (check: PermissionCheck, roleId: string, eventId: string) => PermissionResult
  canAccessModule: (module: string, roleId: string) => boolean
  canInteractWithObject: (objectId: string, action: string, roleId: string, eventId: string) => boolean
  canAccessZone: (zoneId: string, roleId: string, eventId: string) => boolean
}

export const usePermissionEngine = create<PermissionEngineState>()((set, get) => ({
  checkPermission: (check, roleId, eventId) => {
    const role = useRoleStore.getState().getRoleById(roleId)
    if (!role || role.event_id !== eventId) {
      return { allowed: false, reason: 'Role not found or event mismatch' }
    }

    // Host has all permissions
    if (role.type === 'host') {
      return { allowed: true }
    }

    // Check permissions
    const matchingPermission = role.permissions.find(p => {
      const resourceMatch = p.resource === '*' || p.resource === check.resource
      const actionMatch = p.action === check.action
      return resourceMatch && actionMatch
    })

    if (!matchingPermission) {
      return { allowed: false, reason: 'No matching permission found' }
    }

    // Check scope
    if (matchingPermission.scope === 'none') {
      return { allowed: false, reason: 'Scope is none' }
    }

    if (matchingPermission.scope === 'all') {
      return { allowed: true }
    }

    if (matchingPermission.scope === 'own') {
      // Check if object belongs to this role/user
      if (check.object_id) {
        const obj = useObjectStore.getState().getObjectById(check.object_id)
        if (obj && (obj.owner_id === role.user_id || obj.role_id === roleId)) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Object does not belong to role' }
      }
      return { allowed: true } // If no object_id, assume own scope is allowed
    }

    if (matchingPermission.scope === 'zone') {
      if (check.zone_id) {
        // Check if role has access to this zone
        const canAccess = get().canAccessZone(check.zone_id, roleId, eventId)
        return { allowed: canAccess, reason: canAccess ? undefined : 'Zone access denied' }
      }
      return { allowed: false, reason: 'Zone ID required for zone scope' }
    }

    return { allowed: false, reason: 'Unknown scope' }
  },

  canAccessModule: (module, roleId) => {
    const role = useRoleStore.getState().getRoleById(roleId)
    if (!role) return false
    if (role.type === 'host') return true
    return role.accessible_modules.includes(module)
  },

  canInteractWithObject: (objectId, action, roleId, eventId) => {
    const role = useRoleStore.getState().getRoleById(roleId)
    if (!role || role.event_id !== eventId) return false

    if (role.type === 'host') return true

    const obj = useObjectStore.getState().getObjectById(objectId)
    if (!obj || obj.event_id !== eventId) return false

    // Check object permissions
    const objPermission = obj.permissions.find(p => p.role_id === roleId)
    if (objPermission && objPermission.actions.includes(action)) {
      return true
    }

    // Check role's object interaction rights
    const interactionRight = role.object_interaction_rights.find(
      r => r.object_type === obj.type && r.actions.includes(action)
    )
    if (interactionRight) {
      // If zone_id is specified, check zone access
      if (interactionRight.zone_id && obj.zone_id !== interactionRight.zone_id) {
        return false
      }
      return true
    }

    return false
  },

  canAccessZone: (zoneId, roleId, eventId) => {
    const role = useRoleStore.getState().getRoleById(roleId)
    if (!role || role.event_id !== eventId) return false

    if (role.type === 'host') return true

    // Get event to check zone access - import dynamically to avoid circular dependency
    // For now, we'll check if the role has zone access through a different mechanism
    // This will be enhanced when we have zone-role mapping in the role store
    return true // Placeholder - will be enhanced with proper zone checking
  }
}))

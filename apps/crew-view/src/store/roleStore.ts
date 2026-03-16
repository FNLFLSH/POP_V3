import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Role, RoleType, Permission } from '../types/role'

interface RoleState {
  roles: Role[]
  currentRoleId: string | null
  getRolesByEvent: (eventId: string) => Role[]
  getRoleById: (roleId: string) => Role | null
  createRole: (eventId: string, type: RoleType, user_id?: string) => Role
  updateRole: (roleId: string, updates: Partial<Role>) => void
  deleteRole: (roleId: string) => void
  setCurrentRole: (roleId: string) => void
  getCurrentRole: () => Role | null
  assignUserToRole: (roleId: string, user_id: string) => void
}

const getDefaultPermissions = (type: RoleType): Permission[] => {
  switch (type) {
    case 'host':
      return [
        { resource: '*', action: 'read', scope: 'all' },
        { resource: '*', action: 'write', scope: 'all' },
        { resource: '*', action: 'delete', scope: 'all' },
        { resource: '*', action: 'execute', scope: 'all' }
      ]
    case 'vendor':
      return [
        { resource: 'inventory', action: 'read', scope: 'own' },
        { resource: 'inventory', action: 'write', scope: 'own' },
        { resource: 'payments', action: 'read', scope: 'own' },
        { resource: 'payments', action: 'write', scope: 'own' },
        { resource: 'qr_codes', action: 'read', scope: 'own' },
        { resource: 'qr_codes', action: 'execute', scope: 'own' }
      ]
    case 'door':
      return [
        { resource: 'tickets', action: 'read', scope: 'all' },
        { resource: 'tickets', action: 'execute', scope: 'all' },
        { resource: 'attendance', action: 'read', scope: 'all' },
        { resource: 'attendance', action: 'write', scope: 'all' }
      ]
    case 'dj':
    case 'stage_manager':
      return [
        { resource: 'performance_queue', action: 'read', scope: 'all' },
        { resource: 'performance_queue', action: 'write', scope: 'all' },
        { resource: 'media', action: 'read', scope: 'all' },
        { resource: 'media', action: 'write', scope: 'all' }
      ]
    case 'bartender':
      return [
        { resource: 'inventory', action: 'read', scope: 'own' },
        { resource: 'inventory', action: 'write', scope: 'own' },
        { resource: 'payments', action: 'read', scope: 'own' },
        { resource: 'payments', action: 'write', scope: 'own' }
      ]
    case 'security':
      return [
        { resource: 'attendance', action: 'read', scope: 'all' },
        { resource: 'tickets', action: 'read', scope: 'all' },
        { resource: 'zones', action: 'read', scope: 'all' }
      ]
    default:
      return []
  }
}

const getDefaultModules = (type: RoleType): string[] => {
  switch (type) {
    case 'host':
      return ['dashboard', 'metrics', 'role_management', 'queue_control', 'checklist', 'spatial_designer', 'permissions']
    case 'vendor':
      return ['pos_terminal', 'inventory', 'sales_dashboard', 'qr_validation']
    case 'door':
      return ['qr_scanner', 'ticket_validation', 'attendance_counter', 'role_escalation']
    case 'dj':
      return ['performance_queue', 'media_upload', 'timing_controls', 'status_signals']
    case 'stage_manager':
      return ['performance_queue', 'media_upload', 'timing_controls', 'status_signals', 'backstage_access']
    case 'bartender':
      return ['inventory', 'pos_terminal', 'sales_dashboard']
    case 'security':
      return ['attendance', 'zone_monitoring', 'incident_reporting']
    default:
      return []
  }
}

export const useRoleStore = create<RoleState>()(
  persist(
    (set, get) => ({
      roles: [],
      currentRoleId: null,
      getRolesByEvent: (eventId) => {
        return get().roles.filter(r => r.event_id === eventId)
      },
      getRoleById: (roleId) => {
        return get().roles.find(r => r.id === roleId) || null
      },
      createRole: (eventId, type, user_id) => {
        const newRole: Role = {
          id: `role-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          event_id: eventId,
          type,
          user_id,
          permissions: getDefaultPermissions(type),
          accessible_modules: getDefaultModules(type),
          object_interaction_rights: [],
          data_visibility: [],
          created_at: new Date()
        }
        set((state) => ({
          roles: [...state.roles, newRole]
        }))
        return newRole
      },
      updateRole: (roleId, updates) => {
        set((state) => ({
          roles: state.roles.map(r =>
            r.id === roleId ? { ...r, ...updates } : r
          )
        }))
      },
      deleteRole: (roleId) => {
        set((state) => ({
          roles: state.roles.filter(r => r.id !== roleId),
          currentRoleId: state.currentRoleId === roleId ? null : state.currentRoleId
        }))
      },
      setCurrentRole: (roleId) => {
        const role = get().roles.find(r => r.id === roleId)
        if (role) {
          set({ currentRoleId: roleId })
        }
      },
      getCurrentRole: () => {
        const { currentRoleId, roles } = get()
        if (!currentRoleId) return null
        return roles.find(r => r.id === currentRoleId) || null
      },
      assignUserToRole: (roleId, user_id) => {
        set((state) => ({
          roles: state.roles.map(r =>
            r.id === roleId ? { ...r, user_id } : r
          )
        }))
      }
    }),
    {
      name: 'role-storage'
    }
  )
)

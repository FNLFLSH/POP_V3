export type RoleType = 'host' | 'vendor' | 'door' | 'dj' | 'stage_manager' | 'security' | 'bartender'

export interface Role {
  id: string
  event_id: string
  type: RoleType
  user_id?: string
  name?: string
  permissions: Permission[]
  accessible_modules: string[]
  object_interaction_rights: ObjectInteractionRight[]
  data_visibility: DataVisibilityRule[]
  created_at: Date
}

export interface Permission {
  resource: string
  action: 'read' | 'write' | 'delete' | 'execute'
  scope: 'all' | 'own' | 'zone' | 'none'
}

export interface ObjectInteractionRight {
  object_type: string
  actions: string[]
  zone_id?: string
}

export interface DataVisibilityRule {
  data_type: string
  visibility: 'full' | 'partial' | 'none'
  filters?: Record<string, any>
}

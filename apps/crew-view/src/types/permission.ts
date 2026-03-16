export type PermissionAction = 'read' | 'write' | 'delete' | 'execute'
export type PermissionScope = 'all' | 'own' | 'zone' | 'none'

export interface PermissionCheck {
  resource: string
  action: PermissionAction
  scope?: PermissionScope
  object_id?: string
  zone_id?: string
}

export interface PermissionResult {
  allowed: boolean
  reason?: string
}

import { RoleType } from './role'

export type ActionType = 
  | 'ticket_scanned'
  | 'inventory_updated'
  | 'performer_moved'
  | 'payment_processed'
  | 'role_reassigned'
  | 'object_created'
  | 'object_updated'
  | 'object_deleted'
  | 'object_state_changed'
  | 'permission_granted'
  | 'permission_revoked'
  | 'zone_entered'
  | 'zone_exited'

export interface Action {
  id: string
  event_id: string
  type: ActionType
  actor_id: string
  actor_role: RoleType
  target_object_id?: string
  target_zone_id?: string
  payload: Record<string, any>
  timestamp: Date
  result?: ActionResult
}

export interface ActionResult {
  success: boolean
  new_state?: string
  error?: string
  data?: Record<string, any>
}

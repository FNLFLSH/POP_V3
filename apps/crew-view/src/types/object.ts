export type ObjectType = 
  | 'ticket'
  | 'inventory_item'
  | 'performance_slot'
  | 'qr_code'
  | 'payment_terminal'
  | 'media_file'
  | 'checklist_item'
  | 'layout_element'
  | 'bartender_station'
  | 'vendor_booth'
  | 'ticketing_station'

export interface SpatialObject {
  id: string
  event_id: string
  type: ObjectType
  position: [number, number, number]
  state: ObjectState
  owner_id?: string
  role_id?: string
  zone_id?: string
  permissions: ObjectPermission[]
  relationships: ObjectRelationship[]
  metadata: Record<string, any>
  created_at: Date
  updated_at: Date
}

export interface ObjectState {
  current: string
  history: StateTransition[]
  machine: StateMachineDefinition
}

export interface StateTransition {
  from: string
  to: string
  timestamp: Date
  action_id?: string
  actor_id?: string
}

export interface StateMachineDefinition {
  initial: string
  states: Record<string, StateDefinition>
}

export interface StateDefinition {
  on?: Record<string, string> // event -> next state
  entry?: string[]
  exit?: string[]
}

export interface ObjectPermission {
  role_id: string
  actions: string[]
}

export interface ObjectRelationship {
  type: 'parent' | 'child' | 'related' | 'depends_on'
  target_object_id: string
  metadata?: Record<string, any>
}

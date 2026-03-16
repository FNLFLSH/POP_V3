import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Action, ActionType } from '../types/action'
import { usePermissionEngine } from './permissionEngine'
import { useObjectStore } from './objectStore'
import { getNextState, canTransition } from '../engines/objectStateMachine'

interface ActionState {
  actions: Action[]
  getActionsByEvent: (eventId: string) => Action[]
  getActionById: (actionId: string) => Action | null
  dispatchAction: (
    eventId: string,
    type: ActionType,
    actor_id: string,
    actor_role: string,
    payload: Record<string, any>,
    target_object_id?: string,
    target_zone_id?: string
  ) => Promise<Action>
  getActionHistory: (eventId: string, limit?: number) => Action[]
}

export const useActionStore = create<ActionState>()(
  persist(
    (set, get) => ({
      actions: [],
      getActionsByEvent: (eventId) => {
        return get().actions
          .filter(a => a.event_id === eventId)
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      },
      getActionById: (actionId) => {
        return get().actions.find(a => a.id === actionId) || null
      },
      dispatchAction: async (eventId, type, actor_id, actor_role, payload, target_object_id, target_zone_id) => {
        // Check permissions if target object exists
        if (target_object_id) {
          const obj = useObjectStore.getState().getObjectById(target_object_id)
          if (obj) {
            const canInteract = usePermissionEngine.getState().canInteractWithObject(
              target_object_id,
              type,
              actor_id,
              eventId
            )
            if (!canInteract) {
              throw new Error('Permission denied for this action')
            }
          }
        }

        // Process action based on type
        let result = { success: true }
        
        if (target_object_id && type === 'object_state_changed') {
          const obj = useObjectStore.getState().getObjectById(target_object_id)
          if (obj) {
            const newState = payload.new_state as string
            const stateMachine = obj.state.machine
            const currentState = obj.state.current
            
            if (canTransition(stateMachine, currentState, payload.event || 'change')) {
              const nextState = getNextState(stateMachine, currentState, payload.event || 'change') || newState
              useObjectStore.getState().updateObjectState(target_object_id, nextState, undefined, actor_id)
              result = { success: true, new_state: nextState }
            } else {
              result = { success: false, error: 'Invalid state transition' }
            }
          }
        }

        const newAction: Action = {
          id: `action-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          event_id: eventId,
          type,
          actor_id,
          actor_role: actor_role as any,
          target_object_id,
          target_zone_id,
          payload,
          timestamp: new Date(),
          result
        }

        set((state) => ({
          actions: [newAction, ...state.actions]
        }))

        // Emit real-time event (will be handled by realtime service)
        // This is a placeholder - real implementation will use WebSocket

        return newAction
      },
      getActionHistory: (eventId, limit = 100) => {
        return get().getActionsByEvent(eventId).slice(0, limit)
      }
    }),
    {
      name: 'action-storage'
    }
  )
)

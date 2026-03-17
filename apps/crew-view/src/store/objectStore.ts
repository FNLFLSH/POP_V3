import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SpatialObject, ObjectType, ObjectState, StateMachineDefinition } from '../types/object'
import { getStateMachine } from '../engines/objectStateMachine'

interface ObjectState {
  objects: SpatialObject[]
  getObjectsByEvent: (eventId: string) => SpatialObject[]
  getObjectById: (objectId: string) => SpatialObject | null
  createObject: (
    eventId: string,
    type: ObjectType,
    position: [number, number, number],
    zone_id?: string,
    metadata?: Record<string, any>
  ) => SpatialObject
  updateObject: (objectId: string, updates: Partial<SpatialObject>) => void
  deleteObject: (objectId: string) => void
  updateObjectState: (objectId: string, newState: string, action_id?: string, actor_id?: string) => void
  getObjectsByZone: (zoneId: string) => SpatialObject[]
  getObjectsByType: (type: ObjectType, eventId: string) => SpatialObject[]
}

const createInitialState = (type: ObjectType): ObjectState => {
  const machine = getStateMachine(type)
  return {
    current: machine.initial,
    history: [],
    machine
  }
}

export const useObjectStore = create<ObjectState>()(
  persist(
    (set, get) => ({
      objects: [],
      getObjectsByEvent: (eventId) => {
        return get().objects.filter(o => o.event_id === eventId)
      },
      getObjectById: (objectId) => {
        return get().objects.find(o => o.id === objectId) || null
      },
      createObject: (eventId, type, position, zone_id, metadata) => {
        const newObject: SpatialObject = {
          id: `obj-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          event_id: eventId,
          type,
          position,
          state: createInitialState(type),
          zone_id,
          permissions: [],
          relationships: [],
          metadata: metadata ?? {},
          created_at: new Date(),
          updated_at: new Date()
        }
        set((state) => ({
          objects: [...state.objects, newObject]
        }))
        return newObject
      },
      updateObject: (objectId, updates) => {
        set((state) => ({
          objects: state.objects.map(o =>
            o.id === objectId ? { ...o, ...updates, updated_at: new Date() } : o
          )
        }))
      },
      deleteObject: (objectId) => {
        set((state) => ({
          objects: state.objects.filter(o => o.id !== objectId)
        }))
      },
      updateObjectState: (objectId, newState, action_id, actor_id) => {
        set((state) => ({
          objects: state.objects.map(o => {
            if (o.id !== objectId) return o
            
            const transition = {
              from: o.state.current,
              to: newState,
              timestamp: new Date(),
              action_id,
              actor_id
            }
            
            return {
              ...o,
              state: {
                ...o.state,
                current: newState,
                history: [...o.state.history, transition]
              },
              updated_at: new Date()
            }
          })
        }))
      },
      getObjectsByZone: (zoneId) => {
        return get().objects.filter(o => o.zone_id === zoneId)
      },
      getObjectsByType: (type, eventId) => {
        return get().objects.filter(o => o.type === type && o.event_id === eventId)
      }
    }),
    {
      name: 'object-storage'
    }
  )
)

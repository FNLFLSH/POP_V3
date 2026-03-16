import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ObjectType = "bartender" | "vendor" | "ticketing"

export interface SpatialObject {
  id: string
  type: ObjectType
  position: [number, number, number]
}

interface SpatialState {
  objects: SpatialObject[]
  addObject: (type: ObjectType) => void
  updatePosition: (id: string, position: [number, number, number]) => void
}

export const useSpatialStore = create<SpatialState>()(
  persist(
    (set) => ({
      objects: [
        {
          id: 'initial-1',
          type: 'bartender',
          position: [0, 0.5, 0]
        }
      ],
      addObject: (type) => {
        set((state) => ({
          objects: [
            ...state.objects,
            {
              id: `obj-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
              type,
              position: [0, 0.5, 0]
            }
          ]
        }))
      },
      updatePosition: (id, position) => {
        set((state) => ({
          objects: state.objects.map((obj) =>
            obj.id === id ? { ...obj, position } : obj
          )
        }))
      }
    }),
    {
      name: 'spatial-storage'
    }
  )
)

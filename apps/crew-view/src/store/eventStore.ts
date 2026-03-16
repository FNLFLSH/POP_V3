import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Event, SpatialLayout, VenueConfig } from '../types/event'

interface EventState {
  currentEventId: string | null
  events: Event[]
  setCurrentEvent: (eventId: string) => void
  createEvent: (name: string, start_time: Date, location?: string) => Event
  updateEvent: (eventId: string, updates: Partial<Event>) => void
  deleteEvent: (eventId: string) => void
  getCurrentEvent: () => Event | null
}

const defaultVenueConfig: VenueConfig = {
  size: 20,
  wall_height: 3,
  wall_thickness: 0.2
}

const createDefaultSpatialLayout = (): SpatialLayout => ({
  venue_footprint: defaultVenueConfig,
  objects: [],
  zones: []
})

export const useEventStore = create<EventState>()(
  persist(
    (set, get) => ({
      currentEventId: null,
      events: [],
      setCurrentEvent: (eventId) => {
        const event = get().events.find(e => e.id === eventId)
        if (event) {
          set({ currentEventId: eventId })
        }
      },
      createEvent: (name, start_time, location) => {
        const newEvent: Event = {
          id: `event-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          name,
          start_time,
          location,
          spatial_layout: createDefaultSpatialLayout(),
          status: 'draft',
          created_at: new Date()
        }
        set((state) => ({
          events: [...state.events, newEvent],
          currentEventId: newEvent.id
        }))
        return newEvent
      },
      updateEvent: (eventId, updates) => {
        set((state) => ({
          events: state.events.map(e =>
            e.id === eventId ? { ...e, ...updates } : e
          )
        }))
      },
      deleteEvent: (eventId) => {
        set((state) => ({
          events: state.events.filter(e => e.id !== eventId),
          currentEventId: state.currentEventId === eventId ? null : state.currentEventId
        }))
      },
      getCurrentEvent: () => {
        const { currentEventId, events } = get()
        if (!currentEventId) return null
        return events.find(e => e.id === currentEventId) || null
      }
    }),
    {
      name: 'event-storage'
    }
  )
)

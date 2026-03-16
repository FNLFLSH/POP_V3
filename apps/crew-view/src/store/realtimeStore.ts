import { create } from 'zustand'
import { RealtimeEvent, RealtimeEventType } from '../services/realtimeService'

interface RealtimeState {
  events: RealtimeEvent[]
  isConnected: boolean
  lastEvent: RealtimeEvent | null
  addEvent: (event: RealtimeEvent) => void
  clearEvents: () => void
  getEventsByType: (type: RealtimeEventType) => RealtimeEvent[]
}

export const useRealtimeStore = create<RealtimeState>()((set, get) => ({
  events: [],
  isConnected: false,
  lastEvent: null,
  addEvent: (event) => {
    set((state) => ({
      events: [event, ...state.events].slice(0, 100), // Keep last 100 events
      lastEvent: event
    }))
  },
  clearEvents: () => {
    set({ events: [], lastEvent: null })
  },
  getEventsByType: (type) => {
    return get().events.filter(e => e.type === type)
  }
}))

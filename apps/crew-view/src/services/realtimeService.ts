import { Action } from '../types/action'
import { SpatialObject } from '../types/object'

export type RealtimeEventType = 
  | 'action_dispatched'
  | 'object_updated'
  | 'object_state_changed'
  | 'role_updated'
  | 'event_status_changed'

export interface RealtimeEvent {
  type: RealtimeEventType
  event_id: string
  data: any
  timestamp: Date
}

type RealtimeCallback = (event: RealtimeEvent) => void

class RealtimeService {
  private ws: WebSocket | null = null
  private eventId: string | null = null
  private callbacks: Map<RealtimeEventType, Set<RealtimeCallback>> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000

  connect(eventId: string, wsUrl?: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.eventId === eventId) {
      return // Already connected to this event
    }

    this.disconnect()
    this.eventId = eventId

    // For MVP, use local state sync (no actual WebSocket server yet)
    // In production, this would connect to: wsUrl || `ws://localhost:5001/api/events/${eventId}/live`
    console.log(`[RealtimeService] Simulating connection to event: ${eventId}`)
    
    // Simulate WebSocket connection for MVP
    // Real implementation would be:
    /*
    const url = wsUrl || `ws://localhost:5001/api/events/${eventId}/live`
    this.ws = new WebSocket(url)
    
    this.ws.onopen = () => {
      console.log(`[RealtimeService] Connected to event: ${eventId}`)
      this.reconnectAttempts = 0
    }
    
    this.ws.onmessage = (event) => {
      try {
        const realtimeEvent: RealtimeEvent = JSON.parse(event.data)
        this.handleMessage(realtimeEvent)
      } catch (error) {
        console.error('[RealtimeService] Error parsing message:', error)
      }
    }
    
    this.ws.onerror = (error) => {
      console.error('[RealtimeService] WebSocket error:', error)
    }
    
    this.ws.onclose = () => {
      console.log('[RealtimeService] WebSocket closed')
      this.attemptReconnect()
    }
    */
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.eventId = null
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[RealtimeService] Max reconnect attempts reached')
      return
    }

    if (!this.eventId) return

    this.reconnectAttempts++
    setTimeout(() => {
      console.log(`[RealtimeService] Reconnecting (attempt ${this.reconnectAttempts})...`)
      this.connect(this.eventId!)
    }, this.reconnectDelay * this.reconnectAttempts)
  }

  subscribe(eventType: RealtimeEventType, callback: RealtimeCallback): () => void {
    if (!this.callbacks.has(eventType)) {
      this.callbacks.set(eventType, new Set())
    }
    this.callbacks.get(eventType)!.add(callback)

    // Return unsubscribe function
    return () => {
      this.callbacks.get(eventType)?.delete(callback)
    }
  }

  private handleMessage(event: RealtimeEvent): void {
    const callbacks = this.callbacks.get(event.type)
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(event)
        } catch (error) {
          console.error('[RealtimeService] Error in callback:', error)
        }
      })
    }
  }

  // For MVP: Simulate broadcasting actions locally
  // In production, this would be handled by the server
  broadcastAction(action: Action): void {
    const event: RealtimeEvent = {
      type: 'action_dispatched',
      event_id: action.event_id,
      data: action,
      timestamp: new Date()
    }
    this.handleMessage(event)
  }

  broadcastObjectUpdate(object: SpatialObject): void {
    const event: RealtimeEvent = {
      type: 'object_updated',
      event_id: object.event_id,
      data: object,
      timestamp: new Date()
    }
    this.handleMessage(event)
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN
  }
}

export const realtimeService = new RealtimeService()

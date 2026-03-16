import { useEffect, useRef } from 'react'
import { realtimeService, RealtimeEventType, RealtimeEvent } from '../services/realtimeService'
import { useEventStore } from '../store/eventStore'
import { useActionStore } from '../store/actionStore'
import { useObjectStore } from '../store/objectStore'

export function useRealtime(eventId: string | null) {
  const unsubscribeRefs = useRef<Array<() => void>>([])

  useEffect(() => {
    if (!eventId) {
      // Cleanup on unmount or when eventId is null
      unsubscribeRefs.current.forEach(unsub => unsub())
      unsubscribeRefs.current = []
      realtimeService.disconnect()
      return
    }

    // Connect to real-time service
    realtimeService.connect(eventId)

    // Subscribe to action dispatches
    const unsubActions = realtimeService.subscribe('action_dispatched', (event) => {
      // Update local state when actions are dispatched
      const action = event.data
      // Action is already in store, but we can trigger UI updates here
      console.log('[useRealtime] Action dispatched:', action.type)
    })

    // Subscribe to object updates
    const unsubObjects = realtimeService.subscribe('object_updated', (event) => {
      const object = event.data
      // Update object in store
      useObjectStore.getState().updateObject(object.id, object)
    })

    // Subscribe to object state changes
    const unsubStateChanges = realtimeService.subscribe('object_state_changed', (event) => {
      const { object_id, new_state, action_id, actor_id } = event.data
      useObjectStore.getState().updateObjectState(object_id, new_state, action_id, actor_id)
    })

    unsubscribeRefs.current = [unsubActions, unsubObjects, unsubStateChanges]

    return () => {
      unsubscribeRefs.current.forEach(unsub => unsub())
      unsubscribeRefs.current = []
    }
  }, [eventId])

  return {
    isConnected: realtimeService.isConnected(),
    broadcastAction: (action: any) => realtimeService.broadcastAction(action),
    broadcastObjectUpdate: (object: any) => realtimeService.broadcastObjectUpdate(object)
  }
}

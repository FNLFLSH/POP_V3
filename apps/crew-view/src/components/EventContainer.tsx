import { useState } from 'react'
import { useEventStore } from '../store/eventStore'
import { useRoleStore } from '../store/roleStore'
import RoleSelector from './RoleSelector'
import PerspectiveRouter from './PerspectiveRouter'
import './EventContainer.css'

export default function EventContainer() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const events = useEventStore((state) => state.events)
  const setCurrentEvent = useEventStore((state) => state.setCurrentEvent)
  const createEvent = useEventStore((state) => state.createEvent)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [eventName, setEventName] = useState('')
  const [eventLocation, setEventLocation] = useState('')

  const handleCreateEvent = () => {
    setShowCreateForm(true)
  }

  const handleSubmitEvent = (e: React.FormEvent) => {
    e.preventDefault()
    if (eventName.trim()) {
      const startTime = new Date()
      createEvent(eventName.trim(), startTime, eventLocation.trim() || undefined)
      setEventName('')
      setEventLocation('')
      setShowCreateForm(false)
    }
  }

  const handleCancelCreate = () => {
    setEventName('')
    setEventLocation('')
    setShowCreateForm(false)
  }

  const handleSelectEvent = (eventId: string) => {
    setCurrentEvent(eventId)
  }

  if (!currentEvent) {
    return (
      <div className="event-container no-event">
        <div className="event-selector">
          <h2>Select or Create Event</h2>
          {events.length > 0 && (
            <div className="events-list">
              {events.map((event) => (
                <button
                  key={event.id}
                  className="event-button"
                  onClick={() => handleSelectEvent(event.id)}
                >
                  <span className="event-name">{event.name}</span>
                  <span className={`event-status ${event.status}`}>{event.status}</span>
                </button>
              ))}
            </div>
          )}
          {!showCreateForm ? (
            <button className="create-event-btn" onClick={handleCreateEvent}>
              + Create New Event
            </button>
          ) : (
            <form className="create-event-form" onSubmit={handleSubmitEvent}>
              <input
                type="text"
                placeholder="Event name"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="event-name-input"
                autoFocus
                required
              />
              <input
                type="text"
                placeholder="Location (optional)"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="event-location-input"
              />
              <div className="form-actions">
                <button type="submit" className="submit-btn">
                  Create Event
                </button>
                <button type="button" className="cancel-btn" onClick={handleCancelCreate}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="event-container">
      <div className="event-header">
        <div className="event-info">
          <h1>{currentEvent.name}</h1>
          <span className={`event-status-badge ${currentEvent.status}`}>
            {currentEvent.status}
          </span>
        </div>
        <div className="event-actions">
          <select
            className="event-switcher"
            value={currentEvent.id}
            onChange={(e) => handleSelectEvent(e.target.value)}
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
          <button className="new-event-btn" onClick={() => setShowCreateForm(true)}>
            + New Event
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div className="modal-overlay" onClick={handleCancelCreate}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Create New Event</h2>
            <form onSubmit={handleSubmitEvent}>
              <input
                type="text"
                placeholder="Event name"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="event-name-input"
                autoFocus
                required
              />
              <input
                type="text"
                placeholder="Location (optional)"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="event-location-input"
              />
              <div className="form-actions">
                <button type="submit" className="submit-btn">
                  Create Event
                </button>
                <button type="button" className="cancel-btn" onClick={handleCancelCreate}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="event-content">
        <div className="event-sidebar">
          <RoleSelector />
        </div>
        <div className="event-main">
          <PerspectiveRouter />
        </div>
      </div>
    </div>
  )
}

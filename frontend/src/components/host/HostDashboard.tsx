import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './HostDashboard.css';

export default function HostDashboard() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const response = await api.get('/api/host/events');
      setEvents(response.data.events || []);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string, eventTitle: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    
    if (!window.confirm(`Are you sure you want to delete "${eventTitle}"? This action cannot be undone.`)) {
      return;
    }

    setDeletingEventId(eventId);
    try {
      await api.delete(`/api/host/events/${eventId}`);
      // Remove event from list
      setEvents(events.filter(event => event.id !== eventId));
    } catch (error: any) {
      console.error('Failed to delete event:', error);
      alert(error.response?.data?.error || 'Failed to delete event');
    } finally {
      setDeletingEventId(null);
    }
  };

  return (
    <div className="host-dashboard">
      <div className="dashboard-header">
        <h1>Your Events</h1>
        <button
          onClick={() => navigate('/host/create-event')}
          className="create-event-btn"
        >
          + Create Event
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading events...</div>
      ) : (
        <div className="events-section">
          {events.length === 0 ? (
            <div className="empty-state">
              <p>No events yet. Create your first event to get started!</p>
            </div>
          ) : (
            <div className="events-grid">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="event-card"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  <div className="event-card-header">
                    <h3>{event.title}</h3>
                    <button
                      className="delete-event-btn"
                      onClick={(e) => handleDeleteEvent(event.id, event.title, e)}
                      disabled={deletingEventId === event.id}
                      title="Delete event"
                    >
                      {deletingEventId === event.id ? '...' : '×'}
                    </button>
                  </div>
                  <p className="event-status">{event.status}</p>
                  <p className="event-date">
                    {new Date(event.start_time).toLocaleDateString()}
                  </p>
                  {event.location && (
                    <p className="event-location">{event.location}</p>
                  )}
                  <div className="event-stats">
                    <span>{event.tickets_sold || 0} tickets sold</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


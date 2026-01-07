import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './HostDashboard.css';

export default function HostDashboard() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
                  <h3>{event.title}</h3>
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


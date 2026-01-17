import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './EventOverview.css';

export default function EventOverview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'events' | 'analytics' | 'attendees' | 'settings'>('events');

  useEffect(() => {
    if (id) {
      // Load specific event
      api
        .get(`/api/host/events/${id}`)
        .then((res) => {
          setEvent(res.data.event);
          setMetrics(res.data.metrics);
        })
        .catch((err) => {
          console.error('Failed to load event:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      // Load all events
      api
        .get('/api/host/events')
        .then((res) => {
          setEvents(res.data.events);
        })
        .catch((err) => {
          console.error('Failed to load events:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id]);

  if (loading) {
    return (
      <div className="host-dashboard">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="host-dashboard">
      <div className="dashboard-container">
        <aside className="sidebar">
          <h2>POP Tickets</h2>
          <nav className="sidebar-nav">
            <button
              className={activeTab === 'events' ? 'active' : ''}
              onClick={() => {
                setActiveTab('events');
                navigate('/host/events');
              }}
            >
              Events
            </button>
            <button
              className={activeTab === 'analytics' ? 'active' : ''}
              onClick={() => setActiveTab('analytics')}
            >
              Analytics
            </button>
            <button
              className={activeTab === 'attendees' ? 'active' : ''}
              onClick={() => {
                if (id) {
                  navigate(`/host/events/${id}/attendees`);
                }
              }}
            >
              Attendees
            </button>
            <button
              className={activeTab === 'settings' ? 'active' : ''}
              onClick={() => setActiveTab('settings')}
            >
              Settings
            </button>
          </nav>
        </aside>

        <main className="main-panel">
          {id && event ? (
            <>
              <div className="event-header">
                <h1>{event.title}</h1>
                <div className="event-status">
                  <span className={`status-badge ${event.status}`}>{event.status}</span>
                </div>
              </div>

              <div className="stats-row">
                <div className="stat-card">
                  <div className="stat-label">Tickets Sold</div>
                  <div className="stat-value">{metrics?.tickets_sold || 0}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Revenue</div>
                  <div className="stat-value">
                    ${((metrics?.revenue_cents || 0) / 100).toFixed(2)}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Scans</div>
                  <div className="stat-value">{metrics?.scans_count || 0}</div>
                </div>
              </div>

              <div className="divider" />

              <div className="attendees-preview">
                <h2>Recent Attendees</h2>
                <button
                  className="view-all-btn"
                  onClick={() => navigate(`/host/events/${id}/attendees`)}
                >
                  View All Attendees →
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="events-header">
                <h1>Events</h1>
                <button className="create-event-btn">Create Event</button>
              </div>

              <div className="events-list">
                {events.length === 0 ? (
                  <div className="empty-state">
                    <p>No events yet. Create your first event!</p>
                  </div>
                ) : (
                  events.map((evt) => (
                    <div
                      key={evt.id}
                      className="event-card"
                      onClick={() => navigate(`/host/events/${evt.id}`)}
                    >
                      <h3>{evt.title}</h3>
                      <div className="event-card-meta">
                        <span className="event-date">
                          {new Date(evt.start_time).toLocaleDateString()}
                        </span>
                        <span className={`event-status ${evt.status}`}>{evt.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}


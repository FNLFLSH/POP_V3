import { useEffect, useState } from 'react';
import api from '../../utils/api';
import './GlobalAnalytics.css';

export default function GlobalAnalytics() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/analytics')
      .then((res) => {
        setMetrics(res.data);
      })
      .catch((err) => {
        console.error('Failed to load analytics:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="admin-analytics">
        <div className="loading">Loading analytics...</div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="admin-analytics">
        <div className="error">Failed to load analytics</div>
      </div>
    );
  }

  return (
    <div className="admin-analytics">
      <div className="analytics-container">
        <header className="analytics-header">
          <h1>POP Analytics</h1>
          <p className="subtitle">Platform-wide aggregated metrics</p>
        </header>

        <div className="top-metrics">
          <div className="metric-card">
            <div className="metric-label">Total Events</div>
            <div className="metric-value">{metrics.total_events || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Total Tickets Sold</div>
            <div className="metric-value">{metrics.total_tickets_sold || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Total Revenue</div>
            <div className="metric-value">
              ${((metrics.total_revenue_cents || 0) / 100).toLocaleString()}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">SMS Subscribers</div>
            <div className="metric-value">{metrics.total_sms_subscribers || 0}</div>
          </div>
        </div>

        <div className="charts-section">
          <h2>Charts</h2>
          <div className="charts-grid">
            <div className="chart-placeholder">
              <h3>Tickets Over Time</h3>
              <p>Chart placeholder - integrate charting library</p>
            </div>
            <div className="chart-placeholder">
              <h3>Revenue by City</h3>
              <p>Chart placeholder - integrate charting library</p>
            </div>
            <div className="chart-placeholder">
              <h3>Events per Week</h3>
              <p>Chart placeholder - integrate charting library</p>
            </div>
          </div>
        </div>

        {metrics.revenue_stats && (
          <div className="additional-stats">
            <h2>Revenue Statistics</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Average Revenue per Event</span>
                <span className="stat-value">
                  ${((metrics.revenue_stats.avg_revenue_per_event_cents || 0) / 100).toFixed(2)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Events with Revenue</span>
                <span className="stat-value">{metrics.revenue_stats.events_with_revenue || 0}</span>
              </div>
            </div>
          </div>
        )}

        {metrics.ticket_stats && (
          <div className="additional-stats">
            <h2>Ticket Statistics</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Average Tickets per Event</span>
                <span className="stat-value">
                  {Math.round(metrics.ticket_stats.avg_tickets_per_event || 0)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Max Tickets per Event</span>
                <span className="stat-value">
                  {metrics.ticket_stats.max_tickets_per_event || 0}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


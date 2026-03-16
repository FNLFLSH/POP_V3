import { Role } from '../../types/role'
import { useActionStore } from '../../store/actionStore'
import './SecurityView.css'

interface SecurityViewProps {
  role: Role
}

export default function SecurityView({ role }: SecurityViewProps) {
  const recentActions = useActionStore((state) => 
    state.getActionHistory(role.event_id, 20)
  )

  return (
    <div className="security-view">
      <div className="security-header">
        <h1>Security Dashboard</h1>
      </div>

      <div className="security-grid">
        <div className="security-panel attendance-panel">
          <h2>Attendance Monitoring</h2>
          <div className="attendance-stats">
            <div className="stat">
              <div className="stat-label">Total Scanned</div>
              <div className="stat-value">
                {recentActions.filter(a => a.type === 'ticket_scanned').length}
              </div>
            </div>
            <div className="stat">
              <div className="stat-label">Zone Entries</div>
              <div className="stat-value">
                {recentActions.filter(a => a.type === 'zone_entered').length}
              </div>
            </div>
          </div>
        </div>

        <div className="security-panel zones-panel">
          <h2>Zone Monitoring</h2>
          <div className="zones-list">
            <div className="zone-item">
              <span className="zone-name">Main Floor</span>
              <span className="zone-status active">Active</span>
            </div>
            <div className="zone-item">
              <span className="zone-name">VIP Area</span>
              <span className="zone-status active">Active</span>
            </div>
            <div className="zone-item">
              <span className="zone-name">Backstage</span>
              <span className="zone-status restricted">Restricted</span>
            </div>
          </div>
        </div>

        <div className="security-panel incidents-panel">
          <h2>Incident Reporting</h2>
          <div className="incidents-list">
            <div className="incident-item">
              <span className="incident-time">No incidents reported</span>
            </div>
          </div>
          <button className="report-incident-btn">Report Incident</button>
        </div>

        <div className="security-panel activity-panel">
          <h2>Recent Activity</h2>
          <div className="activity-list">
            {recentActions.slice(0, 10).map((action) => (
              <div key={action.id} className="activity-item">
                <span className="activity-type">{action.type}</span>
                <span className="activity-time">
                  {new Date(action.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

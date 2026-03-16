import { Role } from '../../types/role'
import { useEventStore } from '../../store/eventStore'
import { useRoleStore } from '../../store/roleStore'
import { useObjectStore } from '../../store/objectStore'
import { useActionStore } from '../../store/actionStore'
import { useGamificationStore } from '../../store/gamificationStore'
import SpatialCanvas from '../SpatialCanvas'
import './HostView.css'

interface HostViewProps {
  role: Role
}

export default function HostView({ role }: HostViewProps) {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const roles = useRoleStore((state) => state.getRolesByEvent(role.event_id))
  const objects = useObjectStore((state) => state.getObjectsByEvent(role.event_id))
  const actions = useActionStore((state) => state.getActionHistory(role.event_id, 20))
  const leaderboard = useGamificationStore((state) => state.getLeaderboard(role.event_id, 5))

  return (
    <div className="host-view">
      <div className="host-header">
        <h1>Host Command Center</h1>
        <div className="event-info">
          <span className="event-name">{currentEvent?.name || 'No Event'}</span>
          <span className={`event-status ${currentEvent?.status}`}>{currentEvent?.status}</span>
        </div>
      </div>

      <div className="host-grid">
        <div className="host-panel metrics-panel">
          <h2>Live Metrics</h2>
          <div className="metrics-grid">
            <div className="metric">
              <div className="metric-label">Total Objects</div>
              <div className="metric-value">{objects.length}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Active Roles</div>
              <div className="metric-value">{roles.length}</div>
            </div>
            <div className="metric">
              <div className="metric-label">Recent Actions</div>
              <div className="metric-value">{actions.length}</div>
            </div>
          </div>
        </div>

        <div className="host-panel spatial-panel">
          <h2>Spatial Layout Designer</h2>
          <div className="canvas-container">
            <SpatialCanvas />
          </div>
        </div>

        <div className="host-panel roles-panel">
          <h2>Role Management</h2>
          <div className="roles-list">
            {roles.map((r) => (
              <div key={r.id} className="role-item">
                <span className="role-type">{r.type}</span>
                {r.user_id && <span className="role-user">User: {r.user_id.slice(0, 8)}</span>}
              </div>
            ))}
          </div>
          <button className="add-role-btn">+ Add Role</button>
        </div>

        <div className="host-panel actions-panel">
          <h2>Recent Actions</h2>
          <div className="actions-list">
            {actions.slice(0, 10).map((action) => (
              <div key={action.id} className="action-item">
                <span className="action-type">{action.type}</span>
                <span className="action-time">
                  {new Date(action.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="host-panel leaderboard-panel">
          <h2>Leaderboard</h2>
          <div className="leaderboard-list">
            {leaderboard.map((entry, index) => (
              <div key={entry.role_id} className="leaderboard-item">
                <span className="rank">#{index + 1}</span>
                <span className="role-type">{entry.role_type}</span>
                <span className="points">{entry.points} pts</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

import { Role } from '../../types/role'
import { useActionStore } from '../../store/actionStore'
import { useGamificationStore } from '../../store/gamificationStore'
import './DoorView.css'

interface DoorViewProps {
  role: Role
}

export default function DoorView({ role }: DoorViewProps) {
  const scans = useActionStore((state) => 
    state.getActionHistory(role.event_id, 50).filter(a => a.type === 'ticket_scanned')
  )
  const score = useGamificationStore((state) => state.getScoreByRole(role.id))

  return (
    <div className="door-view">
      <div className="door-header">
        <h1>Door Scanner</h1>
        <div className="door-stats">
          <span className="scan-count">{scans.length} Scanned</span>
          <span className="points">{score?.points || 0} pts</span>
        </div>
      </div>

      <div className="door-main">
        <div className="scanner-panel">
          <h2>QR Scanner</h2>
          <div className="scanner-interface">
            <div className="scanner-display">
              <div className="scanner-icon">📷</div>
              <p>Point camera at QR code</p>
            </div>
            <button className="scan-btn">Scan Ticket</button>
          </div>
        </div>

        <div className="validation-panel">
          <h2>Ticket Validation</h2>
          <div className="validation-status">
            <div className="status-indicator valid">✓ Valid</div>
            <div className="status-indicator invalid">✗ Invalid</div>
          </div>
        </div>

        <div className="attendance-panel">
          <h2>Attendance Counter</h2>
          <div className="attendance-display">
            <div className="attendance-number">{scans.length}</div>
            <div className="attendance-label">Total Scanned</div>
          </div>
        </div>

        <div className="recent-scans-panel">
          <h2>Recent Scans</h2>
          <div className="scans-list">
            {scans.slice(0, 10).map((scan) => (
              <div key={scan.id} className="scan-item">
                <span className="scan-time">
                  {new Date(scan.timestamp).toLocaleTimeString()}
                </span>
                <span className="scan-ticket">
                  Ticket: {scan.target_object_id?.slice(0, 8) || 'N/A'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

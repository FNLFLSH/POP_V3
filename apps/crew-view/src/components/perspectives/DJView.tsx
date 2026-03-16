import { Role } from '../../types/role'
import { useObjectStore } from '../../store/objectStore'
import { useActionStore } from '../../store/actionStore'
import './DJView.css'

interface DJViewProps {
  role: Role
}

export default function DJView({ role }: DJViewProps) {
  const performanceSlots = useObjectStore((state) => 
    state.getObjectsByType('performance_slot', role.event_id)
  )
  const mediaFiles = useObjectStore((state) => 
    state.getObjectsByType('media_file', role.event_id)
  )

  const scheduled = performanceSlots.filter(s => s.state.current === 'scheduled')
  const inQueue = performanceSlots.filter(s => s.state.current === 'in_queue')
  const live = performanceSlots.filter(s => s.state.current === 'live')

  return (
    <div className="dj-view">
      <div className="dj-header">
        <h1>DJ Queue Control</h1>
      </div>

      <div className="dj-grid">
        <div className="dj-panel queue-panel">
          <h2>Performance Queue</h2>
          <div className="queue-sections">
            <div className="queue-section">
              <h3>Scheduled ({scheduled.length})</h3>
              <div className="queue-list">
                {scheduled.map((slot) => (
                  <div key={slot.id} className="queue-item">
                    <span className="slot-name">{slot.metadata.name || 'Performance'}</span>
                    <span className="slot-time">{slot.metadata.start_time || 'TBD'}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="queue-section">
              <h3>In Queue ({inQueue.length})</h3>
              <div className="queue-list">
                {inQueue.map((slot) => (
                  <div key={slot.id} className="queue-item active">
                    <span className="slot-name">{slot.metadata.name || 'Performance'}</span>
                    <button className="start-btn">Start</button>
                  </div>
                ))}
              </div>
            </div>

            <div className="queue-section">
              <h3>Live</h3>
              {live.length > 0 ? (
                <div className="live-performance">
                  <div className="live-item">
                    <span className="slot-name">{live[0].metadata.name || 'Performance'}</span>
                    <button className="end-btn">End</button>
                  </div>
                </div>
              ) : (
                <div className="no-live">No live performance</div>
              )}
            </div>
          </div>
        </div>

        <div className="dj-panel media-panel">
          <h2>Media Library</h2>
          <div className="media-list">
            {mediaFiles.map((file) => (
              <div key={file.id} className="media-item">
                <span className="media-name">{file.metadata.name || 'Media File'}</span>
                <button className="play-btn">Play</button>
              </div>
            ))}
          </div>
          <button className="upload-btn">Upload Media</button>
        </div>

        <div className="dj-panel timing-panel">
          <h2>Timing Controls</h2>
          <div className="timing-display">
            <div className="current-time">00:00</div>
            <div className="timing-controls">
              <button className="timing-btn">⏮</button>
              <button className="timing-btn">⏸</button>
              <button className="timing-btn">⏭</button>
            </div>
          </div>
        </div>

        <div className="dj-panel status-panel">
          <h2>Status Signals</h2>
          <div className="status-signals">
            <div className="signal-item">
              <span className="signal-label">Ready</span>
              <div className="signal-indicator ready"></div>
            </div>
            <div className="signal-item">
              <span className="signal-label">Playing</span>
              <div className="signal-indicator playing"></div>
            </div>
            <div className="signal-item">
              <span className="signal-label">Paused</span>
              <div className="signal-indicator paused"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

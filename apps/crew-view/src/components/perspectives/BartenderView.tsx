import { Role } from '../../types/role'
import { useObjectStore } from '../../store/objectStore'
import { useGamificationStore } from '../../store/gamificationStore'
import './BartenderView.css'

interface BartenderViewProps {
  role: Role
}

export default function BartenderView({ role }: BartenderViewProps) {
  const inventoryItems = useObjectStore((state) => 
    state.getObjectsByType('inventory_item', role.event_id)
  )
  const bartenderStations = useObjectStore((state) => 
    state.getObjectsByType('bartender_station', role.event_id)
  )
  const score = useGamificationStore((state) => state.getScoreByRole(role.id))

  return (
    <div className="bartender-view">
      <div className="bartender-header">
        <h1>Bar Inventory</h1>
        <div className="bartender-score">
          <span className="points">{score?.points || 0} pts</span>
        </div>
      </div>

      <div className="bartender-grid">
        <div className="bartender-panel inventory-panel">
          <h2>Inventory Tracker</h2>
          <div className="inventory-list">
            {inventoryItems.map((item) => (
              <div key={item.id} className="inventory-item">
                <span className="item-name">{item.metadata.name || 'Item'}</span>
                <span className={`item-state ${item.state.current}`}>
                  {item.state.current}
                </span>
                <span className="item-quantity">
                  {item.metadata.quantity || 0} units
                </span>
              </div>
            ))}
          </div>
          <button className="update-inventory-btn">Update Inventory</button>
        </div>

        <div className="bartender-panel stations-panel">
          <h2>Bar Stations</h2>
          <div className="stations-list">
            {bartenderStations.map((station) => (
              <div key={station.id} className="station-item">
                <span className="station-name">Station {station.id.slice(0, 8)}</span>
                <span className={`station-status ${station.state.current}`}>
                  {station.state.current}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bartender-panel pos-panel">
          <h2>POS Terminal</h2>
          <div className="pos-interface">
            <div className="pos-display">
              <div className="pos-total">$0.00</div>
            </div>
            <div className="pos-buttons">
              <button className="pos-btn">Cash</button>
              <button className="pos-btn">Card</button>
            </div>
          </div>
        </div>

        <div className="bartender-panel sales-panel">
          <h2>Sales Dashboard</h2>
          <div className="sales-stats">
            <div className="stat">
              <div className="stat-label">Today's Sales</div>
              <div className="stat-value">$0.00</div>
            </div>
            <div className="stat">
              <div className="stat-label">Items Sold</div>
              <div className="stat-value">0</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

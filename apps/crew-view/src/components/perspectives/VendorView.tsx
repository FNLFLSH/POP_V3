import { Role } from '../../types/role'
import { useObjectStore } from '../../store/objectStore'
import { useActionStore } from '../../store/actionStore'
import { useGamificationStore } from '../../store/gamificationStore'
import './VendorView.css'

interface VendorViewProps {
  role: Role
}

export default function VendorView({ role }: VendorViewProps) {
  const inventoryItems = useObjectStore((state) => 
    state.getObjectsByType('inventory_item', role.event_id)
  )
  const vendorBooths = useObjectStore((state) => 
    state.getObjectsByType('vendor_booth', role.event_id)
  )
  const recentActions = useActionStore((state) => 
    state.getActionHistory(role.event_id, 10).filter(a => 
      a.type === 'payment_processed' || a.type === 'inventory_updated'
    )
  )
  const score = useGamificationStore((state) => state.getScoreByRole(role.id))

  return (
    <div className="vendor-view">
      <div className="vendor-header">
        <h1>Vendor POS Terminal</h1>
        <div className="vendor-score">
          <span className="points">{score?.points || 0} pts</span>
        </div>
      </div>

      <div className="vendor-grid">
        <div className="vendor-panel pos-panel">
          <h2>Point of Sale</h2>
          <div className="pos-interface">
            <div className="pos-display">
              <div className="pos-total">$0.00</div>
            </div>
            <div className="pos-buttons">
              <button className="pos-btn">Cash</button>
              <button className="pos-btn">Card</button>
              <button className="pos-btn">QR Code</button>
            </div>
          </div>
        </div>

        <div className="vendor-panel inventory-panel">
          <h2>Inventory Tracker</h2>
          <div className="inventory-list">
            {inventoryItems.map((item) => (
              <div key={item.id} className="inventory-item">
                <span className="item-name">{item.metadata.name || 'Item'}</span>
                <span className={`item-state ${item.state.current}`}>
                  {item.state.current}
                </span>
                <span className="item-quantity">
                  Qty: {item.metadata.quantity || 0}
                </span>
              </div>
            ))}
          </div>
          <button className="update-inventory-btn">Update Inventory</button>
        </div>

        <div className="vendor-panel sales-panel">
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
            <div className="stat">
              <div className="stat-label">Transactions</div>
              <div className="stat-value">{recentActions.length}</div>
            </div>
          </div>
        </div>

        <div className="vendor-panel qr-panel">
          <h2>QR Validation</h2>
          <div className="qr-scanner">
            <button className="scan-btn">Scan QR Code</button>
            <div className="qr-results">
              {recentActions
                .filter(a => a.type === 'payment_processed')
                .map((action) => (
                  <div key={action.id} className="qr-result">
                    Payment: ${(action.payload.amount || 0) / 100}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

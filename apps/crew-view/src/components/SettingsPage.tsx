import './SettingsPage.css'

interface SettingsPageProps {
  onBack: () => void
}

export default function SettingsPage({ onBack }: SettingsPageProps) {
  return (
    <div className="settings-page">
      <div className="settings-header">
        <button className="settings-back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1 className="settings-title">Settings</h1>
      </div>

      <div className="settings-body">
        <section className="settings-section">
          <h2 className="settings-section-title">Account</h2>
          <div className="settings-group">
            <div className="settings-row">
              <span className="settings-label">Display Name</span>
              <span className="settings-value placeholder">Coming soon</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">Email</span>
              <span className="settings-value placeholder">Coming soon</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">Password</span>
              <span className="settings-value placeholder">Coming soon</span>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="settings-section-title">Preferences</h2>
          <div className="settings-group">
            <div className="settings-row">
              <span className="settings-label">Notifications</span>
              <div className="settings-toggle disabled" aria-disabled="true" />
            </div>
            <div className="settings-row">
              <span className="settings-label">Dark Mode</span>
              <div className="settings-toggle disabled" aria-disabled="true" />
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2 className="settings-section-title">Venue</h2>
          <div className="settings-group">
            <div className="settings-row">
              <span className="settings-label">Default Venue</span>
              <span className="settings-value placeholder">Coming soon</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">Units</span>
              <span className="settings-value placeholder">ft / m</span>
            </div>
          </div>
        </section>

        <div className="settings-footer">
          <p className="settings-version">POP v0.1.0 — Design Labs Preview</p>
        </div>
      </div>
    </div>
  )
}

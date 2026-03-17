import './AboutPage.css'

interface AboutPageProps {
  onBack: () => void
}

export default function AboutPage({ onBack }: AboutPageProps) {
  return (
    <div className="about-page">
      <div className="about-header">
        <button className="about-back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <div className="about-body">
        <div className="about-logo">
          <span className="about-logo-letter">P</span>
          <span className="about-logo-letter">O</span>
          <span className="about-logo-letter">P</span>
        </div>

        <p className="about-tagline">Your venue. Your crew. Your event.</p>

        <div className="about-description">
          <p>
            POP is an intelligent venue management platform built for the people who make events happen —
            owners, engineers, vendors, and crew.
          </p>
          <p>
            Start by describing your space to our AI agent and watch it build your floor plan in real time.
            Assign roles, manage sessions, and give every team member the exact view they need — nothing more, nothing less.
          </p>
          <p>
            Designed first for music studios and live event spaces, POP brings your blueprint to life the moment you go live.
          </p>
        </div>

        <div className="about-pills">
          <span className="about-pill">AI Venue Builder</span>
          <span className="about-pill">Role-Based Views</span>
          <span className="about-pill">Real-Time Sync</span>
          <span className="about-pill">Design Labs</span>
        </div>

        <div className="about-footer">
          <p className="about-version">v0.1.0 — Design Labs Preview</p>
          <p className="about-copy">Made with ✦ for creators everywhere</p>
        </div>
      </div>
    </div>
  )
}

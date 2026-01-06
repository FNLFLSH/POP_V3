import { Link } from 'react-router-dom';
import './Home.css';

export default function Home() {
  return (
    <div className="home">
      <div className="home-hero">
        <div className="home-content">
          <h1 className="home-logo">POP</h1>
          <p className="home-tagline">Your Night. Your Tickets.</p>
          <p className="home-description">
            Experience the best events in your city. Get instant access with POP.
          </p>
          
          <div className="home-cta">
            <Link to="/events/demo-event" className="cta-button">
              View Demo Event
            </Link>
            <p className="cta-subtext">Test the full ticket purchase flow</p>
          </div>
        </div>
        
        <div className="home-visual">
          <div className="gradient-orb orb-1"></div>
          <div className="gradient-orb orb-2"></div>
          <div className="gradient-orb orb-3"></div>
        </div>
      </div>
    </div>
  );
}

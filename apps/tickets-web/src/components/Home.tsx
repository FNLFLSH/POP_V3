import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

export default function Home() {
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          
          // Hide header when scrolling down (after 100px), show when scrolling up
          if (currentScrollY > 100) {
            if (currentScrollY > lastScrollY) {
              // Scrolling down - hide header
              setIsHeaderHidden(true);
            } else {
              // Scrolling up - show header
              setIsHeaderHidden(false);
            }
          } else {
            // Near top - always show header
            setIsHeaderHidden(false);
          }
          
          setLastScrollY(currentScrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      // Show header when mouse is near top (within 100px)
      if (e.clientY < 100) {
        setIsHeaderHidden(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [lastScrollY]);

  return (
    <div className="home">
      <div 
        className="header-hover-zone"
        onMouseEnter={() => setIsHeaderHidden(false)}
      />
      <header ref={headerRef} className={`home-header ${isHeaderHidden ? 'hidden' : ''}`}>
        <div className="home-header-content">
          <h1 className="home-header-logo">POP</h1>
          <nav className="home-header-nav">
            <Link to="/public" className="nav-link">Events</Link>
          </nav>
        </div>
      </header>
      
      <div className="home-hero">
        <div className="home-hero-content-wrapper">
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
    </div>
  );
}

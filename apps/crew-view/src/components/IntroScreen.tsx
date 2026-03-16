import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera, OrbitControls } from '@react-three/drei'
import InfiniteGrid from './InfiniteGrid'
import './IntroScreen.css'

interface IntroScreenProps {
  onEnter: () => void
  onDesignLabs: () => void
}

export default function IntroScreen({ onEnter, onDesignLabs }: IntroScreenProps) {
  const [isHovering, setIsHovering] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  return (
    <div className="intro-screen">
      <div className="intro-background">
        <Canvas camera={{ position: [0, 5, 0], fov: 75 }}>
          <PerspectiveCamera makeDefault position={[0, 5, 0]} fov={75} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableRotate={true}
            autoRotate
            autoRotateSpeed={0.5}
          />
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 5]} intensity={0.8} />
          <InfiniteGrid />
        </Canvas>
      </div>

      <button
        className={`hamburger-menu ${menuOpen ? 'open' : ''}`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Menu"
      >
        <span className="hamburger-line"></span>
        <span className="hamburger-line"></span>
        <span className="hamburger-line"></span>
      </button>

      <button
        className="profile-circle"
        onClick={() => setProfileMenuOpen(!profileMenuOpen)}
        aria-label="Profile"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z" fill="currentColor" />
          <path d="M12 14C7.58172 14 4 16.6863 4 20V22H20V20C20 16.6863 16.4183 14 12 14Z" fill="currentColor" />
        </svg>
      </button>

      {profileMenuOpen && (
        <div className="profile-overlay" onClick={() => setProfileMenuOpen(false)}>
          <div className="profile-menu-content" onClick={(e) => e.stopPropagation()}>
            <div className="profile-header">
              <div className="profile-avatar-large">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z" fill="currentColor" />
                  <path d="M12 14C7.58172 14 4 16.6863 4 20V22H20V20C20 16.6863 16.4183 14 12 14Z" fill="currentColor" />
                </svg>
              </div>
              <h3>Profile</h3>
              <p className="profile-email">user@example.com</p>
            </div>
            <ul className="profile-menu-list">
              <li><button>My Account</button></li>
              <li><button>Settings</button></li>
              <li><button>Help & Support</button></li>
              <li><button className="logout-btn">Logout</button></li>
            </ul>
          </div>
        </div>
      )}

      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(false)}>
          <div className="menu-content" onClick={(e) => e.stopPropagation()}>
            <h3>Menu</h3>
            <ul className="menu-list">
              <li><button onClick={onEnter}>Enter App</button></li>
              <li>
                <button onClick={() => { setMenuOpen(false); onDesignLabs() }}>
                  Design Labs
                </button>
              </li>
              <li><button>Settings</button></li>
              <li><button>About</button></li>
            </ul>
          </div>
        </div>
      )}

      <div className="intro-content">
        <div className="pop-title">
          <span className="letter letter-p">P</span>
          <span className="letter letter-o1">O</span>
          <span className="letter letter-p2">P</span>
        </div>

        <button
          className={`plus-button ${isHovering ? 'hover' : ''}`}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          onClick={onEnter}
        >
          <span className="plus-icon">+</span>
        </button>
      </div>

      {/* Bottom tab bar */}
      <nav className="intro-tab-bar">
        <button className="tab-item tab-active">
          <span className="tab-icon">⬡</span>
          <span className="tab-label">Home</span>
        </button>
        <button className="tab-item" onClick={onDesignLabs}>
          <span className="tab-icon">✦</span>
          <span className="tab-label">Design Labs</span>
        </button>
        <button className="tab-item" onClick={onEnter}>
          <span className="tab-icon">◈</span>
          <span className="tab-label">Builder</span>
        </button>
      </nav>
    </div>
  )
}

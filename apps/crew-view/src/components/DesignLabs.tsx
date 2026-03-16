import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera, OrbitControls } from '@react-three/drei'
import InfiniteGrid from './InfiniteGrid'
import './DesignLabs.css'

interface DesignLabsProps {
  onBack: () => void
  onStartBuilding: () => void
}

interface VenueTemplate {
  id: string
  name: string
  description: string
  roomCount: number
  category: string
  isPartner: boolean
  tags: string[]
  accentColor: string
}

const TEMPLATES: VenueTemplate[] = [
  {
    id: 'ndstry-atl',
    name: 'Ndstry ATL',
    description: 'Full-service music production studio in Atlanta with recording rooms, vocal booths, mastering suite, and event space.',
    roomCount: 10,
    category: 'Music Studio',
    isPartner: true,
    tags: ['recording', 'studio', 'live events'],
    accentColor: '#ff6b35',
  },
  {
    id: 'multi-purpose-venue',
    name: 'The Venue',
    description: 'Flexible multi-purpose event space with main hall, breakout rooms, bar, and stage — built for any type of event.',
    roomCount: 6,
    category: 'Event Space',
    isPartner: false,
    tags: ['events', 'bar', 'stage'],
    accentColor: '#6c63ff',
  },
  {
    id: 'club-layout',
    name: 'Club Standard',
    description: 'Nightclub layout with main floor, VIP section, DJ booth, bar stations, and security checkpoints.',
    roomCount: 7,
    category: 'Nightclub',
    isPartner: false,
    tags: ['nightclub', 'dj', 'bar', 'vip'],
    accentColor: '#00c2a8',
  },
  {
    id: 'pop-up-market',
    name: 'Pop-Up Market',
    description: 'Open floor plan optimized for vendor booths, a central stage, ticket entry, and multiple bar stations.',
    roomCount: 5,
    category: 'Market / Bazaar',
    isPartner: false,
    tags: ['vendors', 'market', 'outdoor'],
    accentColor: '#f59e0b',
  },
  {
    id: 'conference-center',
    name: 'Conference Center',
    description: 'Professional conference layout with keynote hall, breakout rooms, reception, and catering stations.',
    roomCount: 8,
    category: 'Conference',
    isPartner: false,
    tags: ['conference', 'corporate', 'keynote'],
    accentColor: '#3b82f6',
  },
  {
    id: 'rooftop-lounge',
    name: 'Rooftop Lounge',
    description: 'Intimate rooftop setup with lounge zones, a bar, DJ area, and open-air stage — perfect for smaller events.',
    roomCount: 4,
    category: 'Lounge',
    isPartner: false,
    tags: ['rooftop', 'lounge', 'intimate'],
    accentColor: '#ec4899',
  },
]

export default function DesignLabs({ onBack, onStartBuilding }: DesignLabsProps) {
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')

  const categories = ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))]
  const filtered = selectedCategory === 'All'
    ? TEMPLATES
    : TEMPLATES.filter((t) => t.category === selectedCategory)

  return (
    <div className="design-labs">

      {/* ── Hero: 3D canvas + CTA ─────────────────────────── */}
      <div className="dl-hero">
        <div className="dl-hero-canvas">
          <Canvas camera={{ position: [0, 5, 0], fov: 75 }}>
            <PerspectiveCamera makeDefault position={[0, 5, 0]} fov={75} />
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              enableRotate={true}
              autoRotate
              autoRotateSpeed={0.3}
            />
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} />
            <InfiniteGrid />
          </Canvas>
        </div>

        {/* Back button */}
        <button className="dl-back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {/* Hero content */}
        <div className="dl-hero-content">
          <p className="dl-eyebrow">Design Labs</p>
          <h1 className="dl-headline">Build your venue.</h1>
          <p className="dl-subhead">
            Describe your space to our AI and watch it come to life — or start from a partner template below.
          </p>
          <button className="dl-create-btn" onClick={onStartBuilding}>
            <span className="dl-create-icon">✦</span>
            Start from Scratch
          </button>
        </div>
      </div>

      {/* ── Template Library ─────────────────────────────── */}
      <div className="dl-library">

        <div className="dl-library-header">
          <div className="dl-library-title-row">
            <h2 className="dl-library-title">Venue Templates</h2>
            <span className="dl-library-count">{filtered.length} spaces</span>
          </div>

          {/* Category filter pills */}
          <div className="dl-filter-row">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`dl-filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Template grid */}
        <div className="dl-grid">
          {filtered.map((template) => (
            <div
              key={template.id}
              className={`dl-card ${hoveredTemplate === template.id ? 'hovered' : ''}`}
              onMouseEnter={() => setHoveredTemplate(template.id)}
              onMouseLeave={() => setHoveredTemplate(null)}
              style={{ '--card-accent': template.accentColor } as React.CSSProperties}
            >
              {/* Card visual */}
              <div className="dl-card-visual">
                <div className="dl-card-grid-lines" />
                <div className="dl-card-room-preview">
                  {Array.from({ length: template.roomCount }).map((_, i) => (
                    <div
                      key={i}
                      className="dl-room-dot"
                      style={{
                        left: `${15 + (i % 4) * 22}%`,
                        top: `${20 + Math.floor(i / 4) * 40}%`,
                        width: `${14 + (i % 3) * 8}%`,
                        height: `${18 + (i % 2) * 14}%`,
                        background: template.accentColor,
                      }}
                    />
                  ))}
                </div>
                {template.isPartner && (
                  <span className="dl-partner-badge">★ Partner</span>
                )}
              </div>

              {/* Card body */}
              <div className="dl-card-body">
                <div className="dl-card-meta">
                  <span className="dl-card-category">{template.category}</span>
                  <span className="dl-card-rooms">{template.roomCount} rooms</span>
                </div>
                <h3 className="dl-card-name">{template.name}</h3>
                <p className="dl-card-desc">{template.description}</p>

                <div className="dl-card-tags">
                  {template.tags.map((tag) => (
                    <span key={tag} className="dl-tag">{tag}</span>
                  ))}
                </div>

                <button
                  className="dl-card-btn"
                  onClick={onStartBuilding}
                  style={{ background: template.accentColor }}
                >
                  Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom Tab Bar ────────────────────────────────── */}
      <nav className="dl-tab-bar">
        <button className="tab-item" onClick={onBack}>
          <span className="tab-icon">⬡</span>
          <span className="tab-label">Home</span>
        </button>
        <button className="tab-item tab-active">
          <span className="tab-icon">✦</span>
          <span className="tab-label">Design Labs</span>
        </button>
        <button className="tab-item" onClick={onStartBuilding}>
          <span className="tab-icon">◈</span>
          <span className="tab-label">Builder</span>
        </button>
      </nav>
    </div>
  )
}

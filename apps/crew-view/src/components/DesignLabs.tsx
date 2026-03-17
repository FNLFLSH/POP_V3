import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera, OrbitControls } from '@react-three/drei'
import InfiniteGrid from './InfiniteGrid'
import { useEventStore } from '../store/eventStore'
import { useObjectStore } from '../store/objectStore'
import './DesignLabs.css'

interface DesignLabsProps {
  onBack: () => void
  onStartBuilding: () => void
}

interface TemplateRoom {
  label: string
  width: number
  depth: number
  x: number
  z: number
  color: string
}

interface VenueTemplate {
  id: string
  name: string
  description: string
  category: string
  isPartner: boolean
  tags: string[]
  accentColor: string
  rooms: TemplateRoom[]
}

const TEMPLATES: VenueTemplate[] = [
  {
    id: 'ndstry-atl',
    name: 'Ndstry ATL',
    description: 'Full-service music production studio in Atlanta with recording rooms, vocal booths, mastering suite, and event space.',
    category: 'Music Studio',
    isPartner: true,
    tags: ['recording', 'studio', 'live events'],
    accentColor: '#ff6b35',
    rooms: [
      { label: 'Stage',         width: 6,   depth: 4,   x:  3,    z: -6,   color: '#ff6b35' },
      { label: 'Studio A',      width: 4,   depth: 4,   x: -5,    z: -6,   color: '#e85d04' },
      { label: 'Studio B',      width: 4,   depth: 3,   x: -5,    z: -1,   color: '#e85d04' },
      { label: 'Control Room',  width: 5,   depth: 3,   x:  2.5,  z: -1,   color: '#9d4edd' },
      { label: 'Vocal Booth A', width: 2,   depth: 2,   x: -5,    z:  3,   color: '#ff6b35' },
      { label: 'Vocal Booth B', width: 2,   depth: 2,   x: -2,    z:  3,   color: '#ff6b35' },
      { label: 'Mastering',     width: 3,   depth: 3,   x:  5,    z:  2,   color: '#3a86ff' },
      { label: 'Lounge',        width: 4,   depth: 3,   x:  1,    z:  5.5, color: '#50c878' },
      { label: 'Reception',     width: 5,   depth: 2.5, x: -3,    z:  6.5, color: '#f59e0b' },
      { label: 'Garage',        width: 3,   depth: 2.5, x:  5,    z:  6.5, color: '#aaaaaa' },
    ],
  },
  {
    id: 'multi-purpose-venue',
    name: 'The Venue',
    description: 'Flexible multi-purpose event space with main hall, breakout rooms, bar, and stage — built for any type of event.',
    category: 'Event Space',
    isPartner: false,
    tags: ['events', 'bar', 'stage'],
    accentColor: '#6c63ff',
    rooms: [
      { label: 'Main Hall',     width: 8,   depth: 6,   x:  0,   z: -2,  color: '#6c63ff' },
      { label: 'Stage',         width: 5,   depth: 3,   x:  0,   z: -7,  color: '#9d4edd' },
      { label: 'Bar',           width: 3,   depth: 2,   x: -5.5, z:  2,  color: '#3a86ff' },
      { label: 'Breakout A',    width: 3,   depth: 3,   x:  5,   z:  2,  color: '#6c63ff' },
      { label: 'Breakout B',    width: 3,   depth: 3,   x:  5,   z:  6,  color: '#6c63ff' },
      { label: 'Reception',     width: 5,   depth: 2.5, x:  0,   z:  7,  color: '#f59e0b' },
    ],
  },
  {
    id: 'club-layout',
    name: 'Club Standard',
    description: 'Nightclub layout with main floor, VIP section, DJ booth, bar stations, and security checkpoints.',
    category: 'Nightclub',
    isPartner: false,
    tags: ['nightclub', 'dj', 'bar', 'vip'],
    accentColor: '#00c2a8',
    rooms: [
      { label: 'Main Floor',  width: 9,   depth: 7,   x:  0,   z: -1,  color: '#00c2a8' },
      { label: 'DJ Booth',    width: 2,   depth: 2,   x:  0,   z: -5,  color: '#9d4edd' },
      { label: 'VIP Section', width: 4,   depth: 3,   x: -6,   z: -4,  color: '#3a86ff' },
      { label: 'Bar',         width: 3,   depth: 2,   x:  6,   z:  0,  color: '#00c2a8' },
      { label: 'Bar 2',       width: 3,   depth: 2,   x: -6,   z:  1,  color: '#00c2a8' },
      { label: 'Entry',       width: 4,   depth: 2,   x:  0,   z:  6,  color: '#f59e0b' },
      { label: 'Security',    width: 2,   depth: 2,   x:  4,   z:  6,  color: '#aaaaaa' },
    ],
  },
  {
    id: 'pop-up-market',
    name: 'Pop-Up Market',
    description: 'Open floor plan optimized for vendor booths, a central stage, ticket entry, and multiple bar stations.',
    category: 'Market / Bazaar',
    isPartner: false,
    tags: ['vendors', 'market', 'outdoor'],
    accentColor: '#f59e0b',
    rooms: [
      { label: 'Market Floor', width: 10,  depth: 7,   x:  0,   z:  0,  color: '#f59e0b' },
      { label: 'Stage',        width: 4,   depth: 3,   x:  0,   z: -6,  color: '#ff6b35' },
      { label: 'Bar',          width: 3,   depth: 2,   x: -6,   z:  4,  color: '#3a86ff' },
      { label: 'Ticket Entry', width: 4,   depth: 2,   x:  0,   z:  6,  color: '#50c878' },
      { label: 'Food Zone',    width: 3,   depth: 2,   x:  6,   z:  4,  color: '#f59e0b' },
    ],
  },
  {
    id: 'conference-center',
    name: 'Conference Center',
    description: 'Professional conference layout with keynote hall, breakout rooms, reception, and catering stations.',
    category: 'Conference',
    isPartner: false,
    tags: ['conference', 'corporate', 'keynote'],
    accentColor: '#3b82f6',
    rooms: [
      { label: 'Keynote Hall', width: 8,   depth: 5,   x:  0,   z: -4,  color: '#3b82f6' },
      { label: 'Breakout A',   width: 3,   depth: 3,   x: -5,   z:  1,  color: '#6c63ff' },
      { label: 'Breakout B',   width: 3,   depth: 3,   x:  0,   z:  1,  color: '#6c63ff' },
      { label: 'Breakout C',   width: 3,   depth: 3,   x:  5,   z:  1,  color: '#6c63ff' },
      { label: 'Catering',     width: 3,   depth: 2,   x: -5,   z:  5,  color: '#f59e0b' },
      { label: 'Reception',    width: 5,   depth: 2,   x:  1.5, z:  5,  color: '#3b82f6' },
      { label: 'AV Room',      width: 2,   depth: 2,   x:  5,   z:  5,  color: '#aaaaaa' },
      { label: 'Green Room',   width: 3,   depth: 2,   x:  0,   z: -7.5,color: '#50c878' },
    ],
  },
  {
    id: 'rooftop-lounge',
    name: 'Rooftop Lounge',
    description: 'Intimate rooftop setup with lounge zones, a bar, DJ area, and open-air stage — perfect for smaller events.',
    category: 'Lounge',
    isPartner: false,
    tags: ['rooftop', 'lounge', 'intimate'],
    accentColor: '#ec4899',
    rooms: [
      { label: 'Lounge A',  width: 4,   depth: 4,   x: -4,   z: -3,  color: '#ec4899' },
      { label: 'Lounge B',  width: 4,   depth: 4,   x:  4,   z: -3,  color: '#ec4899' },
      { label: 'DJ Area',   width: 2.5, depth: 2.5, x:  0,   z: -5,  color: '#9d4edd' },
      { label: 'Bar',       width: 3,   depth: 2,   x:  0,   z:  2,  color: '#3a86ff' },
    ],
  },
]

export default function DesignLabs({ onBack, onStartBuilding }: DesignLabsProps) {
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const createEvent = useEventStore((state) => state.createEvent)
  const getCurrentEvent = useEventStore((state) => state.getCurrentEvent)
  const createObject = useObjectStore((state) => state.createObject)

  const categories = ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))]
  const filtered = selectedCategory === 'All'
    ? TEMPLATES
    : TEMPLATES.filter((t) => t.category === selectedCategory)

  const handleUseTemplate = (template: VenueTemplate) => {
    // Get or create an event to attach objects to
    let event = getCurrentEvent()
    if (!event) {
      event = createEvent(template.name, new Date())
    }

    // Create each room as a layout_element object with isRoom metadata
    template.rooms.forEach((room) => {
      createObject(
        event!.id,
        'layout_element',
        [room.x, 0, room.z],
        undefined,
        {
          isRoom: true,
          label: room.label,
          width: room.width,
          depth: room.depth,
          color: room.color,
        }
      )
    })

    onStartBuilding()
  }

  return (
    <div className="design-labs">

      {/* ── Hero ─────────────────────────────────────────────── */}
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

        <button className="dl-back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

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

      {/* ── Template Library ──────────────────────────────────── */}
      <div className="dl-library">

        <div className="dl-library-header">
          <div className="dl-library-title-row">
            <h2 className="dl-library-title">Venue Templates</h2>
            <span className="dl-library-count">{filtered.length} spaces</span>
          </div>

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

        <div className="dl-grid">
          {filtered.map((template) => (
            <div
              key={template.id}
              className={`dl-card ${hoveredTemplate === template.id ? 'hovered' : ''}`}
              onMouseEnter={() => setHoveredTemplate(template.id)}
              onMouseLeave={() => setHoveredTemplate(null)}
              style={{ '--card-accent': template.accentColor } as React.CSSProperties}
            >
              {/* Card visual — actual room shapes */}
              <div className="dl-card-visual">
                <div className="dl-card-grid-lines" />
                <svg className="dl-card-floor-plan" viewBox="-10 -10 20 20" preserveAspectRatio="xMidYMid meet">
                  {template.rooms.map((room, i) => (
                    <rect
                      key={i}
                      x={room.x - room.width / 2}
                      y={room.z - room.depth / 2}
                      width={room.width}
                      height={room.depth}
                      fill={room.color}
                      opacity={hoveredTemplate === template.id ? 0.7 : 0.35}
                      rx={0.3}
                    />
                  ))}
                </svg>
                {template.isPartner && (
                  <span className="dl-partner-badge">★ Partner</span>
                )}
              </div>

              <div className="dl-card-body">
                <div className="dl-card-meta">
                  <span className="dl-card-category">{template.category}</span>
                  <span className="dl-card-rooms">{template.rooms.length} rooms</span>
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
                  onClick={() => handleUseTemplate(template)}
                  style={{ background: template.accentColor }}
                >
                  Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom Tab Bar ────────────────────────────────────── */}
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

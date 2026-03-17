import { useState, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrthographicCamera,
  PerspectiveCamera,
  OrbitControls,
  Line,
} from '@react-three/drei'
import { Vector3 } from 'three'
import ZoneRenderer from './ZoneRenderer'
import ObjectRenderer from './ObjectRenderer'
import VenueRoom2D from './VenueRoom2D'
import VenueObject2D from './VenueObject2D'
import { useObjectStore } from '../store/objectStore'
import { useEventStore } from '../store/eventStore'
import { useRoleStore } from '../store/roleStore'
import { usePermissionEngine } from '../store/permissionEngine'
import './VenueCanvas.css'

interface VenueCanvasProps {
  initialMode?: '2d' | '3d'
  onTransitionComplete?: (venueName: string) => void
}

// ── Easing ─────────────────────────────────────────────────────────

function easeOutBack(t: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return t >= 1 ? 1 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

// ── Inner R3F components ────────────────────────────────────────────

// Drives the transitionProgress ref from 0 → 1 over ~900ms, then triggers onDone
function TransitionDriver({
  modeRef,
  transitionRef,
  onDone,
}: {
  modeRef: React.MutableRefObject<string>
  transitionRef: React.MutableRefObject<number>
  onDone: () => void
}) {
  const firedRef = useRef(false)

  useFrame((_, delta) => {
    if (modeRef.current !== 'transitioning') return
    transitionRef.current = Math.min(transitionRef.current + delta / 0.9, 1)
    if (transitionRef.current >= 1 && !firedRef.current) {
      firedRef.current = true
      onDone()
    }
  })

  return null
}

// Lerps the perspective camera from [0,20,0] toward [10,10,10] during transition
function CameraAnimator({
  modeRef,
}: {
  modeRef: React.MutableRefObject<string>
}) {
  const { camera } = useThree()
  const targetPos = new Vector3(10, 10, 10)

  useFrame((_, delta) => {
    if (modeRef.current !== 'transitioning') return
    camera.position.lerp(targetPos, delta * 1.6)
    camera.lookAt(0, 0, 0)
  })

  return null
}

// Staggered wall-rise animation
const VENUE_SIZE = 20
const WALL_HEIGHT = 3
const WALL_THICK = 0.2

function AnimatedWalls({
  modeRef,
  transitionRef,
}: {
  modeRef: React.MutableRefObject<string>
  transitionRef: React.MutableRefObject<number>
}) {
  const w1 = useRef<any>(null)
  const w2 = useRef<any>(null)
  const w3 = useRef<any>(null)
  const w4 = useRef<any>(null)
  const walls = [w1, w2, w3, w4]

  useFrame(() => {
    if (modeRef.current === '2d') return
    walls.forEach((ref, i) => {
      if (!ref.current) return
      const progress = transitionRef.current
      const delay = i * 0.13
      const adjusted = Math.max(0, Math.min((progress - delay) / (1 - delay * 3), 1))
      const s = easeOutBack(adjusted)
      ref.current.scale.y = Math.max(0.001, s)
      ref.current.position.y = (WALL_HEIGHT / 2) * Math.max(0.001, s)
    })
  })

  const wallConfigs = [
    { pos: [0, 0, -VENUE_SIZE / 2] as [number, number, number], args: [VENUE_SIZE, WALL_HEIGHT, WALL_THICK] as [number, number, number] },
    { pos: [0, 0,  VENUE_SIZE / 2] as [number, number, number], args: [VENUE_SIZE, WALL_HEIGHT, WALL_THICK] as [number, number, number] },
    { pos: [ VENUE_SIZE / 2, 0, 0] as [number, number, number], args: [WALL_THICK, WALL_HEIGHT, VENUE_SIZE] as [number, number, number] },
    { pos: [-VENUE_SIZE / 2, 0, 0] as [number, number, number], args: [WALL_THICK, WALL_HEIGHT, VENUE_SIZE] as [number, number, number] },
  ]

  return (
    <>
      {wallConfigs.map((cfg, i) => (
        <mesh
          key={i}
          ref={walls[i]}
          position={cfg.pos}
          scale={[1, 0.001, 1]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={cfg.args} />
          <meshStandardMaterial color="#d0d0d0" />
        </mesh>
      ))}
    </>
  )
}

// Blueprint outline shown in 2D mode
function VenueOutline({ size }: { size: number }) {
  const h = size / 2
  const pts: [number, number, number][] = [
    [-h, 0.01, -h],
    [ h, 0.01, -h],
    [ h, 0.01,  h],
    [-h, 0.01,  h],
    [-h, 0.01, -h],
  ]
  return <Line points={pts} color="#ff6b35" lineWidth={2} />
}

// Static floor tile (used during transition + 3D mode)
function VenueFloor({ size }: { size: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#e8e8e8" />
    </mesh>
  )
}

// 2D grid using gridHelper primitive
function TopDownGrid({ size }: { size: number }) {
  return (
    <gridHelper
      args={[size * 2, size * 2, '#cccccc', '#e8e8e8']}
      position={[0, 0.001, 0]}
    />
  )
}

// ── Main VenueCanvas ─────────────────────────────────────────────────

export default function VenueCanvas({
  initialMode = '3d',
  onTransitionComplete,
}: VenueCanvasProps) {
  const [mode, setMode] = useState<'2d' | 'transitioning' | '3d'>(initialMode)
  const modeRef = useRef<string>(initialMode)
  const transitionRef = useRef(0)
  const orbitControlsRef = useRef<any>(null)

  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const objects = useObjectStore((state) =>
    currentEvent ? state.getObjectsByEvent(currentEvent.id) : []
  )
  const canInteractWithObject = usePermissionEngine((state) => state.canInteractWithObject)

  const visibleObjects = objects.filter((obj) => {
    if (!currentRole) return true
    if (currentRole.type === 'host') return true
    return canInteractWithObject(obj.id, 'read', currentRole.id, currentEvent?.id || '')
  })

  const rooms = objects.filter((o) => o.metadata?.isRoom)
  const smartObjects = objects.filter((o) => !o.metadata?.isRoom)

  const handleTransitionDone = () => {
    modeRef.current = '3d'
    setMode('3d')
    setTimeout(() => {
      const name = currentEvent?.name || 'your venue'
      onTransitionComplete?.(name)
    }, 1200)
  }

  const startTransition = () => {
    transitionRef.current = 0
    modeRef.current = 'transitioning'
    setMode('transitioning')
  }

  return (
    <div className="venue-canvas-wrapper">
      <Canvas shadows>
        {/* ── Camera ── */}
        {mode === '2d' ? (
          <OrthographicCamera
            makeDefault
            position={[0, 20, 0]}
            zoom={30}
            near={0.1}
            far={200}
            up={[0, 1, 0]}
          />
        ) : (
          <PerspectiveCamera
            makeDefault
            position={[0, 20, 0]}
            fov={50}
          />
        )}

        {/* ── Controls ── */}
        <OrbitControls
          ref={orbitControlsRef}
          enableRotate={mode === '3d'}
          enablePan={mode !== 'transitioning'}
          enableZoom={mode !== 'transitioning'}
          maxPolarAngle={mode === '2d' ? 0 : Math.PI / 2}
          minPolarAngle={mode === '2d' ? 0 : 0}
        />

        {/* ── Lighting ── */}
        <ambientLight intensity={mode === '2d' ? 1.4 : 0.5} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={mode === '2d' ? 0 : 1}
          castShadow
        />

        {/* ── 2D mode: grid + venue outline ── */}
        {mode === '2d' && (
          <>
            <TopDownGrid size={VENUE_SIZE} />
            <VenueOutline size={VENUE_SIZE} />
          </>
        )}

        {/* ── 2D / transitioning: flat room and object meshes ── */}
        {mode !== '3d' && rooms.map((r) => (
          <VenueRoom2D
            key={r.id}
            object={r}
            mode={mode as '2d' | 'transitioning'}
            orbitControlsRef={orbitControlsRef}
            transitionProgress={transitionRef}
          />
        ))}
        {mode !== '3d' && smartObjects.map((o) => (
          <VenueObject2D
            key={o.id}
            object={o}
            mode={mode as '2d' | 'transitioning'}
            orbitControlsRef={orbitControlsRef}
            transitionProgress={transitionRef}
          />
        ))}

        {/* ── Transitioning / 3D: floor + animated walls ── */}
        {mode !== '2d' && (
          <>
            <VenueFloor size={VENUE_SIZE} />
            <AnimatedWalls modeRef={modeRef} transitionRef={transitionRef} />
            <CameraAnimator modeRef={modeRef} />
            <TransitionDriver
              modeRef={modeRef}
              transitionRef={transitionRef}
              onDone={handleTransitionDone}
            />
          </>
        )}

        {/* ── 3D mode: full object rendering ── */}
        {mode === '3d' && (
          <>
            <ZoneRenderer />
            {visibleObjects.map((obj) => (
              <ObjectRenderer
                key={obj.id}
                object={obj}
                orbitControlsRef={orbitControlsRef}
                canInteract={
                  !currentRole ||
                  currentRole.type === 'host' ||
                  canInteractWithObject(obj.id, 'write', currentRole.id, currentEvent?.id || '')
                }
              />
            ))}
          </>
        )}
      </Canvas>

      {/* ── HTML overlays ── */}
      {mode === '2d' && (
        <div className="canvas-mode-badge">2D Layout Mode</div>
      )}
      {mode === '2d' && rooms.length > 0 && (
        <button className="confirm-layout-btn" onClick={startTransition}>
          ✦ Go Live
        </button>
      )}
    </div>
  )
}

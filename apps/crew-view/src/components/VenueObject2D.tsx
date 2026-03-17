import { useRef } from 'react'
import { TransformControls, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { SpatialObject } from '../types/object'
import { useObjectStore } from '../store/objectStore'

interface VenueObject2DProps {
  object: SpatialObject
  mode: '2d' | 'transitioning'
  orbitControlsRef: React.RefObject<any>
  transitionProgress: React.MutableRefObject<number>
}

function easeOutBack(t: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return t >= 1 ? 1 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

const TYPE_COLORS: Record<string, string> = {
  bartender_station: '#4a90e2',
  vendor_booth:      '#50c878',
  ticketing_station: '#ff6b6b',
  performance_slot:  '#9c27b0',
  inventory_item:    '#ff9800',
  ticket:            '#00bcd4',
  layout_element:    '#aaaaaa',
}

const TYPE_ICONS: Record<string, string> = {
  bartender_station: '🍸',
  vendor_booth:      '🏪',
  ticketing_station: '🎫',
  performance_slot:  '🎤',
  inventory_item:    '📦',
  ticket:            '🎟️',
}

const FLAT_H = 0.05
const FULL_H = 1.0

export default function VenueObject2D({ object, mode, orbitControlsRef, transitionProgress }: VenueObject2DProps) {
  const meshRef = useRef<any>(null)
  const updateObject = useObjectStore((state) => state.updateObject)

  const color = TYPE_COLORS[object.type] ?? '#888888'
  const icon  = TYPE_ICONS[object.type]  ?? '◉'

  useFrame(() => {
    if (!meshRef.current) return
    if (mode === '2d') {
      meshRef.current.scale.y = FLAT_H
    } else {
      const s = easeOutBack(Math.min(transitionProgress.current, 1))
      meshRef.current.scale.y = FLAT_H + (FULL_H - FLAT_H) * s
    }
  })

  const px = object.position[0]
  const pz = object.position[2]

  return (
    <>
      <TransformControls
        object={meshRef}
        mode="translate"
        enabled={mode === '2d'}
        onChange={() => {
          if (meshRef.current) meshRef.current.position.y = 0.025
        }}
        onMouseDown={(e: any) => {
          if (orbitControlsRef.current) orbitControlsRef.current.enabled = false
          e?.stopPropagation?.()
        }}
        onMouseUp={() => {
          if (orbitControlsRef.current) orbitControlsRef.current.enabled = true
          if (meshRef.current) {
            updateObject(object.id, {
              position: [meshRef.current.position.x, 0, meshRef.current.position.z]
            })
          }
        }}
      >
        <mesh
          ref={meshRef}
          position={[px, 0.025, pz]}
          scale={[1, FLAT_H, 1]}
        >
          <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </TransformControls>

      {/* Icon label — always upright */}
      <Text
        position={[px, 0.12, pz]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.5}
        anchorX="center"
        anchorY="middle"
      >
        {icon}
      </Text>
    </>
  )
}

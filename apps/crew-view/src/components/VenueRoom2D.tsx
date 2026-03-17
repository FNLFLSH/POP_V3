import { useRef } from 'react'
import { TransformControls, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { SpatialObject } from '../types/object'
import { useObjectStore } from '../store/objectStore'

interface VenueRoom2DProps {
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

export default function VenueRoom2D({ object, mode, orbitControlsRef, transitionProgress }: VenueRoom2DProps) {
  const meshRef = useRef<any>(null)
  const updateObject = useObjectStore((state) => state.updateObject)

  const w = (object.metadata?.width as number) ?? 3
  const d = (object.metadata?.depth as number) ?? 3
  const color = (object.metadata?.color as string) ?? '#ff6b35'
  const label = (object.metadata?.label as string) ?? 'Room'

  const FLAT_Y = 0.04
  const RISE_Y = 0.12

  useFrame(() => {
    if (!meshRef.current) return
    if (mode === '2d') {
      meshRef.current.scale.set(w, FLAT_Y, d)
    } else {
      const s = easeOutBack(Math.min(transitionProgress.current, 1))
      meshRef.current.scale.set(w, FLAT_Y + (RISE_Y - FLAT_Y) * s, d)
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
          if (meshRef.current) meshRef.current.position.y = 0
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
          position={[px, 0, pz]}
          scale={[w, FLAT_Y, d]}
          castShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={color} opacity={0.8} transparent />
        </mesh>
      </TransformControls>

      {/* Label — unaffected by mesh scale */}
      <Text
        position={[px, 0.12, pz]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.42}
        color="#111111"
        anchorX="center"
        anchorY="middle"
        maxWidth={w - 0.4}
      >
        {label}
      </Text>
    </>
  )
}

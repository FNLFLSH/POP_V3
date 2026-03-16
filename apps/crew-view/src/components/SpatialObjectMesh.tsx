import { useRef } from 'react'
import { Mesh } from 'three'
import { TransformControls } from '@react-three/drei'
import { SpatialObject, useSpatialStore } from '../store/spatialStore'

interface SpatialObjectMeshProps {
  object: SpatialObject
  orbitControlsRef: React.RefObject<any>
}

export default function SpatialObjectMesh({ object, orbitControlsRef }: SpatialObjectMeshProps) {
  const meshRef = useRef<Mesh>(null)
  const controlsRef = useRef<any>(null)
  const updatePosition = useSpatialStore((state) => state.updatePosition)

  const getColor = () => {
    switch (object.type) {
      case 'bartender':
        return '#4a90e2'
      case 'vendor':
        return '#50c878'
      case 'ticketing':
        return '#ff6b6b'
      default:
        return '#888888'
    }
  }

  const handleObjectChange = () => {
    if (meshRef.current) {
      const pos = meshRef.current.position
      // Lock Y position to 0.5 (keep objects on the floor)
      updatePosition(object.id, [pos.x, 0.5, pos.z])
    }
  }

  return (
    <TransformControls
      ref={controlsRef}
      object={meshRef}
      mode="translate"
      onChange={handleObjectChange}
      onMouseDown={(e) => {
        // Disable orbit controls when dragging
        if (orbitControlsRef.current) {
          orbitControlsRef.current.enabled = false
        }
        e.stopPropagation()
      }}
      onMouseUp={() => {
        // Re-enable orbit controls
        if (orbitControlsRef.current) {
          orbitControlsRef.current.enabled = true
        }
      }}
    >
      <mesh
        ref={meshRef}
        position={object.position}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={getColor()} />
      </mesh>
    </TransformControls>
  )
}

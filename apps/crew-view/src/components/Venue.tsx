import { useRef } from 'react'
import { Mesh } from 'three'
import { useEventStore } from '../store/eventStore'

export default function Venue() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  
  // Default venue config if no event exists yet
  const venueConfig = currentEvent?.spatial_layout?.venue_footprint || {
    size: 20,
    wall_height: 3,
    wall_thickness: 0.2
  }

  const venueSize = venueConfig.size
  const wallHeight = venueConfig.wall_height
  const wallThickness = venueConfig.wall_thickness

  const floorRef = useRef<Mesh>(null)
  const wall1Ref = useRef<Mesh>(null)
  const wall2Ref = useRef<Mesh>(null)
  const wall3Ref = useRef<Mesh>(null)
  const wall4Ref = useRef<Mesh>(null)

  return (
    <group>
      {/* Floor */}
      <mesh
        ref={floorRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[venueSize, venueSize]} />
        <meshStandardMaterial color="#e8e8e8" />
      </mesh>

      {/* Wall 1 - North */}
      <mesh
        ref={wall1Ref}
        position={[0, wallHeight / 2, -venueSize / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[venueSize, wallHeight, wallThickness]} />
        <meshStandardMaterial color="#d0d0d0" />
      </mesh>

      {/* Wall 2 - South */}
      <mesh
        ref={wall2Ref}
        position={[0, wallHeight / 2, venueSize / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[venueSize, wallHeight, wallThickness]} />
        <meshStandardMaterial color="#d0d0d0" />
      </mesh>

      {/* Wall 3 - East */}
      <mesh
        ref={wall3Ref}
        position={[venueSize / 2, wallHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[wallThickness, wallHeight, venueSize]} />
        <meshStandardMaterial color="#d0d0d0" />
      </mesh>

      {/* Wall 4 - West */}
      <mesh
        ref={wall4Ref}
        position={[-venueSize / 2, wallHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[wallThickness, wallHeight, venueSize]} />
        <meshStandardMaterial color="#d0d0d0" />
      </mesh>
    </group>
  )
}

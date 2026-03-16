import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import Venue from './Venue'
import ObjectRenderer from './ObjectRenderer'
import ZoneRenderer from './ZoneRenderer'
import { useObjectStore } from '../store/objectStore'
import { useEventStore } from '../store/eventStore'
import { useRoleStore } from '../store/roleStore'
import { usePermissionEngine } from '../store/permissionEngine'

export default function SpatialCanvas() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const objects = useObjectStore((state) => 
    currentEvent ? state.getObjectsByEvent(currentEvent.id) : []
  )
  const canInteractWithObject = usePermissionEngine((state) => state.canInteractWithObject)
  const orbitControlsRef = useRef<any>(null)

  // Filter objects based on permissions (if role exists, otherwise show all)
  const visibleObjects = objects.filter(obj => {
    if (!currentRole) return true // Show all objects if no role selected
    if (currentRole.type === 'host') return true
    // Check if role can see/interact with this object
    return canInteractWithObject(obj.id, 'read', currentRole.id, currentEvent?.id || '')
  })

  return (
    <Canvas shadows>
      <PerspectiveCamera makeDefault position={[10, 10, 10]} fov={50} />
      <OrbitControls
        ref={orbitControlsRef}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={50}
      />
      
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />

      <Venue />
      <ZoneRenderer />

      {visibleObjects.map((obj) => (
        <ObjectRenderer 
          key={obj.id} 
          object={obj} 
          orbitControlsRef={orbitControlsRef}
          canInteract={currentRole?.type === 'host' || canInteractWithObject(obj.id, 'write', currentRole?.id || '', currentEvent?.id || '')}
        />
      ))}
    </Canvas>
  )
}

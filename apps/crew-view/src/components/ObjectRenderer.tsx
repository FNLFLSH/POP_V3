import { useRef } from 'react'
import { Mesh } from 'three'
import { TransformControls } from '@react-three/drei'
import { SpatialObject } from '../types/object'
import { useObjectStore } from '../store/objectStore'
import { useActionStore } from '../store/actionStore'
import { useRoleStore } from '../store/roleStore'
import { useGamificationStore, getActionPoints } from '../store/gamificationStore'

interface ObjectRendererProps {
  object: SpatialObject
  orbitControlsRef: React.RefObject<any>
  canInteract: boolean
}

export default function ObjectRenderer({ object, orbitControlsRef, canInteract }: ObjectRendererProps) {
  const meshRef = useRef<Mesh>(null)
  const controlsRef = useRef<any>(null)
  const updateObject = useObjectStore((state) => state.updateObject)
  const dispatchAction = useActionStore((state) => state.dispatchAction)
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const addPoints = useGamificationStore((state) => state.addPoints)

  const getColor = () => {
    switch (object.type) {
      case 'bartender_station':
        return '#4a90e2'
      case 'vendor_booth':
        return '#50c878'
      case 'ticketing_station':
        return '#ff6b6b'
      case 'inventory_item':
        return '#ff9800'
      case 'performance_slot':
        return '#9c27b0'
      case 'ticket':
        return '#00bcd4'
      default:
        return '#888888'
    }
  }

  const getStateColor = () => {
    switch (object.state.current) {
      case 'active':
      case 'available':
      case 'valid':
        return '#4caf50'
      case 'inactive':
      case 'sold':
      case 'used':
        return '#9e9e9e'
      case 'out_of_stock':
      case 'invalid':
        return '#f44336'
      case 'live':
      case 'in_queue':
        return '#ffc107'
      default:
        return '#888888'
    }
  }

  const handleObjectChange = () => {
    if (meshRef.current && canInteract) {
      const pos = meshRef.current.position
      // Lock Y position to 0.5 (keep objects on the floor)
      updateObject(object.id, {
        position: [pos.x, 0.5, pos.z]
      })

      // Dispatch action (if role exists)
      if (currentRole) {
        dispatchAction(
          object.event_id,
          'object_updated',
          currentRole.id,
          currentRole.type,
          { position: [pos.x, 0.5, pos.z] },
          object.id
        ).then((action) => {
          // Add gamification points
          if (currentRole) {
            addPoints(currentRole.id, getActionPoints('object_updated'), 'object_updated')
          }
        })
      } else {
        // If no role, just update the object directly
        // This allows AI-created objects to be moved immediately
      }
    }
  }

  return (
    <TransformControls
      ref={controlsRef}
      object={meshRef}
      mode="translate"
      enabled={canInteract}
      onChange={handleObjectChange}
      onMouseDown={(e) => {
        if (orbitControlsRef.current) {
          orbitControlsRef.current.enabled = false
        }
        e.stopPropagation()
      }}
      onMouseUp={() => {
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
        <meshStandardMaterial 
          color={canInteract ? getColor() : '#cccccc'}
          opacity={canInteract ? 1 : 0.5}
          transparent={!canInteract}
        />
      </mesh>
      
      {/* State indicator */}
      <mesh position={[object.position[0], object.position[1] + 0.8, object.position[2]]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color={getStateColor()} />
      </mesh>
    </TransformControls>
  )
}

import { useEventStore } from '../store/eventStore'
import { useRoleStore } from '../store/roleStore'
import { usePermissionEngine } from '../store/permissionEngine'
import { Zone } from '../types/event'

export default function ZoneRenderer() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const canAccessZone = usePermissionEngine((state) => state.canAccessZone)

  if (!currentEvent) return null

  const zones = currentEvent.spatial_layout?.zones || []

  return (
    <>
      {zones.map((zone) => {
        const hasAccess = canAccessZone(zone.id, currentRole.id, currentEvent.id)
        
        return (
          <ZoneMesh
            key={zone.id}
            zone={zone}
            hasAccess={hasAccess}
          />
        )
      })}
    </>
  )
}

interface ZoneMeshProps {
  zone: Zone
  hasAccess: boolean
}

function ZoneMesh({ zone, hasAccess }: ZoneMeshProps) {
  const width = zone.bounds.max_x - zone.bounds.min_x
  const depth = zone.bounds.max_z - zone.bounds.min_z
  const centerX = (zone.bounds.min_x + zone.bounds.max_x) / 2
  const centerZ = (zone.bounds.min_z + zone.bounds.max_z) / 2

  return (
    <group>
      {/* Zone floor */}
      <mesh
        position={[centerX, 0.01, centerZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial
          color={hasAccess ? 'rgba(76, 175, 80, 0.2)' : 'rgba(158, 158, 158, 0.3)'}
          transparent
          opacity={hasAccess ? 0.3 : 0.2}
        />
      </mesh>

      {/* Zone boundaries - simplified wireframe */}
      <group position={[centerX, 0.05, centerZ]}>
        <lineSegments>
          <edgesGeometry args={[width, 0.1, depth]} />
          <lineBasicMaterial
            color={hasAccess ? '#4caf50' : '#9e9e9e'}
            opacity={hasAccess ? 0.5 : 0.3}
            transparent
          />
        </lineSegments>
      </group>
    </group>
  )
}

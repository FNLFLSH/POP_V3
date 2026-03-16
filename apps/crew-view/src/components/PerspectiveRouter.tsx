import { useRoleStore } from '../store/roleStore'
import { usePermissionEngine } from '../store/permissionEngine'
import HostView from './perspectives/HostView'
import VendorView from './perspectives/VendorView'
import DoorView from './perspectives/DoorView'
import DJView from './perspectives/DJView'
import StageManagerView from './perspectives/StageManagerView'
import BartenderView from './perspectives/BartenderView'
import SecurityView from './perspectives/SecurityView'

export default function PerspectiveRouter() {
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const canAccessModule = usePermissionEngine((state) => state.canAccessModule)

  if (!currentRole) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <p>No role selected. Please select a role to view the interface.</p>
      </div>
    )
  }

  switch (currentRole.type) {
    case 'host':
      return <HostView role={currentRole} />
    case 'vendor':
      return <VendorView role={currentRole} />
    case 'door':
      return <DoorView role={currentRole} />
    case 'dj':
      return <DJView role={currentRole} />
    case 'stage_manager':
      return <StageManagerView role={currentRole} />
    case 'bartender':
      return <BartenderView role={currentRole} />
    case 'security':
      return <SecurityView role={currentRole} />
    default:
      return (
        <div style={{ padding: '20px' }}>
          <p>Unknown role type: {currentRole.type}</p>
        </div>
      )
  }
}

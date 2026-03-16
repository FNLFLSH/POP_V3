import DJView from './DJView'
import { Role } from '../../types/role'

interface StageManagerViewProps {
  role: Role
}

export default function StageManagerView({ role }: StageManagerViewProps) {
  // Stage Manager has same interface as DJ but with additional backstage access
  return (
    <div>
      <div style={{ padding: '8px 16px', background: '#fff3cd', borderBottom: '1px solid #ffc107' }}>
        <strong>Stage Manager Mode</strong> - Full backstage access enabled
      </div>
      <DJView role={role} />
    </div>
  )
}

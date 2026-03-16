import { useRoleStore } from '../store/roleStore'
import { useEventStore } from '../store/eventStore'
import { RoleType } from '../types/role'
import './RoleSelector.css'

export default function RoleSelector() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const roles = useRoleStore((state) => 
    currentEvent ? state.getRolesByEvent(currentEvent.id) : []
  )
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const setCurrentRole = useRoleStore((state) => state.setCurrentRole)
  const createRole = useRoleStore((state) => state.createRole)

  const handleRoleSelect = (roleId: string) => {
    setCurrentRole(roleId)
  }

  const handleCreateRole = (type: RoleType) => {
    if (currentEvent) {
      const newRole = createRole(currentEvent.id, type)
      setCurrentRole(newRole.id)
    }
  }

  const roleTypes: RoleType[] = ['host', 'vendor', 'door', 'dj', 'stage_manager', 'bartender', 'security']

  return (
    <div className="role-selector">
      <div className="role-selector-header">
        <h3>Select Role</h3>
      </div>
      
      <div className="current-role">
        {currentRole ? (
          <div className="current-role-info">
            <span className="role-type-badge">{currentRole.type}</span>
            <span className="role-name">{currentRole.name || currentRole.type}</span>
          </div>
        ) : (
          <div className="no-role">No role selected</div>
        )}
      </div>

      <div className="available-roles">
        <h4>Available Roles</h4>
        <div className="roles-list">
          {roles.map((role) => (
            <button
              key={role.id}
              className={`role-button ${currentRole?.id === role.id ? 'active' : ''}`}
              onClick={() => handleRoleSelect(role.id)}
            >
              <span className="role-type">{role.type}</span>
              {role.user_id && (
                <span className="role-user">{role.user_id.slice(0, 8)}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="create-roles">
        <h4>Create New Role</h4>
        <div className="create-role-buttons">
          {roleTypes.map((type) => (
            <button
              key={type}
              className="create-role-btn"
              onClick={() => handleCreateRole(type)}
            >
              + {type}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

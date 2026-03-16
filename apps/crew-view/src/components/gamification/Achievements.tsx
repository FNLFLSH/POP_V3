import { useGamificationStore } from '../../store/gamificationStore'
import { useRoleStore } from '../../store/roleStore'
import './Achievements.css'

export default function Achievements() {
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const achievements = useGamificationStore((state) => 
    currentRole ? state.getAchievements(currentRole.id) : []
  )

  if (!currentRole) {
    return null
  }

  return (
    <div className="achievements">
      <h3>Achievements</h3>
      {achievements.length > 0 ? (
        <div className="achievements-list">
          {achievements.map((achievement) => (
            <div key={achievement.id} className="achievement-item">
              <span className="achievement-icon">{achievement.icon}</span>
              <div className="achievement-info">
                <div className="achievement-name">{achievement.name}</div>
                <div className="achievement-description">{achievement.description}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-achievements">No achievements yet</div>
      )}
    </div>
  )
}

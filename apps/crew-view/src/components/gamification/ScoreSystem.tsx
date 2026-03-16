import { useGamificationStore } from '../../store/gamificationStore'
import { useRoleStore } from '../../store/roleStore'
import './ScoreSystem.css'

export default function ScoreSystem() {
  const currentRole = useRoleStore((state) => state.getCurrentRole())
  const score = useGamificationStore((state) => 
    currentRole ? state.getScoreByRole(currentRole.id) : null
  )

  if (!currentRole || !score) {
    return null
  }

  return (
    <div className="score-system">
      <div className="score-display">
        <div className="score-label">Points</div>
        <div className="score-value">{score.points}</div>
      </div>
      <div className="score-breakdown">
        <div className="breakdown-item">
          <span className="breakdown-label">Actions</span>
          <span className="breakdown-value">
            {Object.values(score.actions_count).reduce((a, b) => a + b, 0)}
          </span>
        </div>
      </div>
    </div>
  )
}

import { useGamificationStore } from '../../store/gamificationStore'
import { useEventStore } from '../../store/eventStore'
import './Leaderboard.css'

export default function Leaderboard() {
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const leaderboard = useGamificationStore((state) => 
    currentEvent ? state.getLeaderboard(currentEvent.id, 10) : []
  )

  if (!currentEvent) {
    return null
  }

  return (
    <div className="leaderboard">
      <h3>Leaderboard</h3>
      {leaderboard.length > 0 ? (
        <div className="leaderboard-list">
          {leaderboard.map((entry, index) => (
            <div key={entry.role_id} className="leaderboard-item">
              <span className="rank">#{index + 1}</span>
              <span className="role-type">{entry.role_type}</span>
              <span className="points">{entry.points} pts</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-scores">No scores yet</div>
      )}
    </div>
  )
}

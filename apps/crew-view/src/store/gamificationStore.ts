import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ActionType } from '../types/action'
import { RoleType } from '../types/role'
import { useRoleStore } from './roleStore'

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  unlocked_at?: Date
}

export interface ScoreEntry {
  role_id: string
  role_type: RoleType
  user_id?: string
  points: number
  actions_count: Record<ActionType, number>
  achievements: Achievement[]
  last_updated: Date
}

interface GamificationState {
  scores: ScoreEntry[]
  getScoreByRole: (roleId: string) => ScoreEntry | null
  getLeaderboard: (eventId: string, limit?: number) => ScoreEntry[]
  addPoints: (roleId: string, points: number, actionType: ActionType) => void
  unlockAchievement: (roleId: string, achievement: Achievement) => void
  getAchievements: (roleId: string) => Achievement[]
  resetScores: (eventId: string) => void
}

const ACTION_POINTS: Record<ActionType, number> = {
  ticket_scanned: 10,
  inventory_updated: 5,
  performer_moved: 15,
  payment_processed: 20,
  role_reassigned: 25,
  object_created: 5,
  object_updated: 3,
  object_deleted: 5,
  object_state_changed: 5,
  permission_granted: 10,
  permission_revoked: 5,
  zone_entered: 2,
  zone_exited: 2
}

const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_scan', name: 'First Scan', description: 'Scanned your first ticket', icon: '🎫' },
  { id: 'scan_master', name: 'Scan Master', description: 'Scanned 100 tickets', icon: '🏆' },
  { id: 'sales_pro', name: 'Sales Pro', description: 'Processed 50 payments', icon: '💰' },
  { id: 'inventory_guru', name: 'Inventory Guru', description: 'Updated inventory 100 times', icon: '📦' },
  { id: 'queue_master', name: 'Queue Master', description: 'Managed 20 performances', icon: '🎵' },
  { id: 'zone_explorer', name: 'Zone Explorer', description: 'Visited all zones', icon: '🗺️' }
]

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set, get) => ({
      scores: [],
      getScoreByRole: (roleId) => {
        return get().scores.find(s => s.role_id === roleId) || null
      },
      getLeaderboard: (eventId, limit = 10) => {
        // Get all roles for this event and their scores
        const roles = useRoleStore.getState().getRolesByEvent(eventId)
        const roleIds = roles.map(r => r.id)
        
        return get().scores
          .filter(s => roleIds.includes(s.role_id))
          .sort((a, b) => b.points - a.points)
          .slice(0, limit)
      },
      addPoints: (roleId, points, actionType) => {
        set((state) => {
          const existing = state.scores.find(s => s.role_id === roleId)
          
          if (existing) {
            const newActionsCount = {
              ...existing.actions_count,
              [actionType]: (existing.actions_count[actionType] || 0) + 1
            }
            
            // Check for achievements
            const newAchievements = [...existing.achievements]
            
            // Scan Master achievement
            if (actionType === 'ticket_scanned' && newActionsCount.ticket_scanned === 100) {
              const achievement = ACHIEVEMENTS.find(a => a.id === 'scan_master')
              if (achievement && !newAchievements.find(a => a.id === achievement.id)) {
                newAchievements.push({ ...achievement, unlocked_at: new Date() })
              }
            }
            
            // Sales Pro achievement
            if (actionType === 'payment_processed' && newActionsCount.payment_processed === 50) {
              const achievement = ACHIEVEMENTS.find(a => a.id === 'sales_pro')
              if (achievement && !newAchievements.find(a => a.id === achievement.id)) {
                newAchievements.push({ ...achievement, unlocked_at: new Date() })
              }
            }
            
            return {
              scores: state.scores.map(s =>
                s.role_id === roleId
                  ? {
                      ...s,
                      points: s.points + points,
                      actions_count: newActionsCount,
                      achievements: newAchievements,
                      last_updated: new Date()
                    }
                  : s
              )
            }
          } else {
            // Get role to determine role_type
            const role = useRoleStore.getState().getRoleById(roleId)
            
            const newScore: ScoreEntry = {
              role_id: roleId,
              role_type: role?.type || 'host',
              points,
              actions_count: { [actionType]: 1 } as any,
              achievements: [],
              last_updated: new Date()
            }
            
            // First scan achievement
            if (actionType === 'ticket_scanned') {
              const achievement = ACHIEVEMENTS.find(a => a.id === 'first_scan')
              if (achievement) {
                newScore.achievements.push({ ...achievement, unlocked_at: new Date() })
              }
            }
            
            return {
              scores: [...state.scores, newScore]
            }
          }
        })
      },
      unlockAchievement: (roleId, achievement) => {
        set((state) => {
          const existing = state.scores.find(s => s.role_id === roleId)
          if (existing) {
            const hasAchievement = existing.achievements.some(a => a.id === achievement.id)
            if (!hasAchievement) {
              return {
                scores: state.scores.map(s =>
                  s.role_id === roleId
                    ? {
                        ...s,
                        achievements: [...s.achievements, { ...achievement, unlocked_at: new Date() }]
                      }
                    : s
                )
              }
            }
          }
          return state
        })
      },
      getAchievements: (roleId) => {
        const score = get().getScoreByRole(roleId)
        return score?.achievements || []
      },
      resetScores: (eventId) => {
        const roles = useRoleStore.getState().getRolesByEvent(eventId)
        const roleIds = roles.map(r => r.id)
        
        set((state) => ({
          scores: state.scores.filter(s => !roleIds.includes(s.role_id))
        }))
      }
    }),
    {
      name: 'gamification-storage'
    }
  )
)

// Helper to get points for an action
export const getActionPoints = (actionType: ActionType): number => {
  return ACTION_POINTS[actionType] || 0
}

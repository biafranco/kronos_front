export interface Achievement {
  id: string
  code: string
  title: string
  description: string
  icon: string | null
  xp: number
  criterion: string
  threshold: number
  unlocked: boolean
  earnedAt: string | null
  progress: number
}

export interface DailyChallenge {
  id: string
  date: string
  code: string
  title: string
  description: string
  criterion: string
  threshold: number
  xp: number
  completedAt: string | null
  progress: number
  completed: boolean
}

export interface ExperienceLog {
  id: string
  points: number
  sourceKey: string
  reason: string
  occurredAt: string
}

export interface GamificationOverview {
  level: number
  title: string
  totalXp: number
  currentXp: number
  requiredXp: number
  nextLevelAt: number
  progress: number

  streak: {
    currentStreak: number
    bestStreak: number
    activeToday: boolean
    totalActiveDays: number
  }

  stats: {
    tasksCompleted: number
    subtasksCompleted: number
    habitsCompleted: number
    goalsCompleted: number
    milestonesCompleted: number
    focusSessionsCompleted: number
    activeHabits: number
  }

  achievements: Achievement[]
  unlockedAchievements: number
  totalAchievements: number
  dailyChallenge: DailyChallenge
  recentExperience: ExperienceLog[]
}
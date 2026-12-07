import type { Category, Origin } from "./task"

export interface HabitSchedule {
  id: string
  minuteOfDay: number
  durationMinutes: number
}

export interface HabitLog {
  id: string
  date: string
  amount: number
  completedAt: string | null
}

export interface HabitHistory {
  date: string
  scheduled: boolean
  completed: boolean
  amount: number
  isFuture: boolean
}

export interface HabitStats {
  nextScheduledDate?: string | null
  currentStreak: number
  bestStreak: number
  scheduledToday: boolean
  completedToday: boolean
  todayAmount: number
  weeklyExpected: number
  weeklyCompleted: number
  consistency: number
  history: HabitHistory[]
}

export interface Habit {
  id: string
  name: string
  description: string | null
  icon: string | null
  weekdays: number[]
  startDate: string
  endDate: string | null
  targetAmount: number
  unit: string | null
  categoryId: string | null
  category: Category | null
  origin: Origin
  logs: HabitLog[]
  schedules: HabitSchedule[]
  stats: HabitStats
}

export interface CreateHabitData {
  name: string
  description?: string | null
  icon?: string | null
  weekdays: number[]
  startDate: string
  endDate?: string | null
  targetAmount?: number
  unit?: string | null
  categoryId?: string | null
  schedules?: {
    minuteOfDay: number
    durationMinutes: number
  }[]
}

export type UpdateHabitData = Partial<CreateHabitData>
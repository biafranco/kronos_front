import type { Category, Origin } from "./task"

export interface GoalMilestone {
  id: string
  title: string
  position: number
  completedAt: string | null
  taskId: string | null
  task: {
    id: string
    title: string
    status: string
  } | null
}

export interface Goal {
  id: string
  title: string
  description: string | null
  dueAt: string | null
  completedAt: string | null
  categoryId: string | null
  category: Category | null
  origin: Origin
  milestones: GoalMilestone[]
  totalMilestones: number
  completedMilestones: number
  progress: number
}

export interface CreateGoalData {
  title: string
  description?: string | null
  dueAt?: string | null
  categoryId?: string | null
}

export type UpdateGoalData = Partial<CreateGoalData>

export interface CreateMilestoneData {
  title: string
  taskId?: string | null
}

export interface UpdateMilestoneData {
  title?: string
  taskId?: string | null
  position?: number
  completed?: boolean
}
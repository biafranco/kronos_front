export type Priority = "LOW" | "MEDIUM" | "HIGH"

export type TaskStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"

export type Origin = "MANUAL" | "AI" | "WHATSAPP"

export interface Category {
  id: string
  name: string
  color: string | null
  icon: string | null
}

export interface Subtask {
  id: string
  title: string
  position: number
  estimatedMinutes: number | null
  completedAt: string | null
  origin: Origin
  taskId: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  priority: Priority
  status: TaskStatus
  origin: Origin
  dueAt: string | null
  estimatedMinutes: number | null
  completedAt: string | null
  categoryId: string | null
  category: Category | null
  subtasks: Subtask[]
  archivedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateTaskData {
  title: string
  description?: string | null
  priority?: Priority
  dueAt?: string | null
  estimatedMinutes?: number | null
  categoryId?: string | null
}

export type UpdateTaskData = Partial<CreateTaskData>
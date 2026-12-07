export type FocusPhase = "FOCUS" | "BREAK"

export type FocusStatus =
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"

export interface FocusSession {
  id: string
  phase: FocusPhase
  status: FocusStatus
  plannedSeconds: number
  elapsedSeconds: number
  startedAt: string | null
  lastResumedAt: string | null
  endedAt: string | null
  taskId: string | null
  subtaskId: string | null
  task?: { title: string } | null
  subtask?: { title: string } | null
  createdAt: string
  updatedAt: string
}

export interface CreateFocusSessionData {
  phase: FocusPhase
  plannedSeconds: number
  taskId?: string
  subtaskId?: string
}
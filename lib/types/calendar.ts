import type { Category, Origin } from "./task"

export type CalendarItemType =
  | "event"
  | "task"
  | "habit"
  | "goal"

export type CalendarItemSource =
  | "EVENT"
  | "ENTRY"
  | "DEADLINE"
  | "RECURRENCE"

export interface CalendarItem {
  id: string
  entityId: string
  title: string
  description: string | null
  type: CalendarItemType
  source: CalendarItemSource
  startsAt: string
  endsAt: string | null
  allDay: boolean
  completed: boolean
  categoryId: string | null
  durationMinutes: number
  conflict: boolean
  conflictIds: string[]
  date: string
}

export interface CalendarDay {
  date: string
  items: CalendarItem[]
  scheduledMinutes: number
  availabilityMinutes: number | null
  overloaded: boolean
  hasConflicts: boolean
}

export interface CalendarResponse {
  from: string
  to: string
  timezone: string
  days: CalendarDay[]
}

export interface Event {
  id: string
  title: string
  description: string | null
  location: string | null
  startsAt: string
  endsAt: string
  allDay: boolean
  origin: Origin
  categoryId: string | null
  category: Category | null
}

export interface CreateEventData {
  title: string
  description?: string
  location?: string
  startsAt: string
  endsAt: string
  allDay?: boolean
  categoryId?: string | null
}

export type UpdateEventData =
  Partial<CreateEventData>

export interface CalendarEntry {
  id: string
  startsAt: string
  endsAt: string
  taskId: string | null
  habitId: string | null
  goalId: string | null
}

export interface CreateCalendarEntryData {
  startsAt: string
  endsAt: string
  taskId?: string
  habitId?: string
  goalId?: string
}

export interface UpdateCalendarEntryData {
  startsAt?: string
  endsAt?: string
}
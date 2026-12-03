"use client"

import { useActivityRefresh } from "./use-activity-refresh"
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react"
import type {
  CreateTaskData,
  UpdateTaskData,
} from "@/lib/types/task"

import type {
  CreateHabitData,
  UpdateHabitData,
} from "@/lib/types/habit"

import type {
  CreateGoalData,
  UpdateGoalData,
} from "@/lib/types/goal"

import { calendarApi } from "@/lib/api/calendar"
import { eventsApi } from "@/lib/api/events"
import { tasksApi } from "@/lib/api/tasks"
import { habitsApi } from "@/lib/api/habits"
import { goalsApi } from "@/lib/api/goals"
import { categoriesApi } from "@/lib/api/categories"

import type {
  CalendarResponse,
  CreateEventData,
  UpdateEventData,
  CreateCalendarEntryData,
  UpdateCalendarEntryData,
} from "@/lib/types/calendar"

import type {
  Task,
  Category,
} from "@/lib/types/task"

import type { Habit } from "@/lib/types/habit"
import type { Goal } from "@/lib/types/goal"

export function useCalendar(
  from: string,
  to: string,
) {
  const [calendar, setCalendar] =
    useState<CalendarResponse | null>(null)

  const [tasks, setTasks] = useState<Task[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [categories, setCategories] =
    useState<Category[]>([])

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const lock = useRef(false)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current

    setLoading(true)
    setError("")

    try {
      const result = await Promise.all([
        calendarApi.list(from, to),
        tasksApi.list(),
        habitsApi.list(),
        goalsApi.list(),
        categoriesApi.list(),
      ])

      if (currentRequest !== requestId.current) {
        return
      }

      setCalendar(result[0])
      setTasks(result[1])
      setHabits(result[2])
      setGoals(result[3])
      setCategories(result[4])
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar calendário",
        )
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }, [from, to])

  useActivityRefresh(load)

  useEffect(() => {
    const timer = setTimeout(load, 0)

    return () => {
      clearTimeout(timer)
      requestId.current += 1
    }
  }, [load])

  async function execute(
    action: () => Promise<unknown>,
  ) {
    if (lock.current) return false

    lock.current = true
    setBusy(true)
    setError("")

    try {
      await action()
      await load()
      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível realizar a operação",
      )

      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return {
    calendar,
    tasks,
    habits,
    goals,
    categories,
    loading,
    busy,
    error,
    reload: load,

    createEvent: (data: CreateEventData) =>
      execute(() => eventsApi.create(data)),

    updateEvent: (
      id: string,
      data: UpdateEventData,
    ) =>
      execute(() => eventsApi.update(id, data)),

    deleteEvent: (id: string) =>
      execute(() => eventsApi.remove(id)),

    createEntry: (
      data: CreateCalendarEntryData,
    ) =>
      execute(() => calendarApi.createEntry(data)),

    updateEntry: (
      id: string,
      data: UpdateCalendarEntryData,
    ) =>
      execute(() =>
        calendarApi.updateEntry(id, data),
      ),

    deleteEntry: (id: string) =>
      execute(() =>
        calendarApi.removeEntry(id),
      ),

    toggleTask: (
      id: string,
      completed: boolean,
    ) =>
      execute(() =>
        tasksApi.complete(id, completed),
      ),

    logHabit: (
      id: string,
      date: string,
      amount: number,
    ) =>
      execute(() =>
        habitsApi.log(id, date, amount),
      ),

    toggleGoal: (
      id: string,
      completed: boolean,
    ) =>
      execute(() =>
        goalsApi.complete(id, completed),
      ),
      createTask: (data: CreateTaskData) =>
  execute(() => tasksApi.create(data)),

  updateTask: (id: string, data: UpdateTaskData) =>
    execute(() => tasksApi.update(id, data)),

  deleteTask: (id: string) =>
    execute(() => tasksApi.remove(id)),

  createHabit: (data: CreateHabitData) =>
    execute(() => habitsApi.create(data)),

  updateHabit: (id: string, data: UpdateHabitData) =>
    execute(() => habitsApi.update(id, data)),

  deleteHabit: (id: string) =>
    execute(() => habitsApi.remove(id)),

  createGoal: (data: CreateGoalData) =>
    execute(() => goalsApi.create(data)),

  updateGoal: (id: string, data: UpdateGoalData) =>
    execute(() => goalsApi.update(id, data)),

  deleteGoal: (id: string) =>
    execute(() => goalsApi.remove(id)),
  }
}
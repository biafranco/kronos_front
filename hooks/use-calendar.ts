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

import { ApiError } from "@/lib/api/client"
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
  const [warnings, setWarnings] = useState<string[]>([])

  const lock = useRef(false)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current

    setLoading(true)
    setError("")

    try {
      const result = await calendarApi.list(from, to)
      if (currentRequest === requestId.current) setCalendar(result)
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

  const loadOptions = useCallback(async () => {
    try {
      const [nextTasks, nextHabits, nextGoals, nextCategories] = await Promise.all([
        tasksApi.list(), habitsApi.list(), goalsApi.list(), categoriesApi.list(),
      ])
      setTasks(nextTasks)
      setHabits(nextHabits)
      setGoals(nextGoals)
      setCategories(nextCategories)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar atividades")
    }
  }, [])

  const reload = useCallback(() => Promise.all([load(), loadOptions()]), [load, loadOptions])
  useActivityRefresh(reload)

  useEffect(() => {
    const timer = setTimeout(loadOptions, 0)
    return () => clearTimeout(timer)
  }, [loadOptions])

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
    setWarnings([])

    try {
      const result = await action()
      if (typeof result === "object" && result && "warnings" in result && Array.isArray(result.warnings)) {
        setWarnings(result.warnings.filter((warning): warning is string => typeof warning === "string"))
      }
      await reload()
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) await load()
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
    calendar: calendar?.from === from && calendar.to === to ? calendar : null,
    tasks,
    habits,
    goals,
    categories,
    loading,
    busy,
    error,
    warnings,
    reload,

    createEvent: (data: CreateEventData) =>
      execute(() => eventsApi.create(data)),

    updateEvent: (
      id: string,
      data: UpdateEventData,
    ) =>
      execute(() => eventsApi.update(id, data)),

    deleteEvent: (id: string, revision?: number) =>
      execute(() => eventsApi.remove(id, revision)),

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

    deleteEntry: (id: string, revision?: number) =>
      execute(() =>
        calendarApi.removeEntry(id, revision),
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
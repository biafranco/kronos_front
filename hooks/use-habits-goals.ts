"use client"

import { useActivityRefresh } from "./use-activity-refresh"
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react"

import { habitsApi } from "@/lib/api/habits"
import { goalsApi } from "@/lib/api/goals"
import { categoriesApi } from "@/lib/api/categories"
import { tasksApi } from "@/lib/api/tasks"

import type {
  Habit,
  CreateHabitData,
  UpdateHabitData,
} from "@/lib/types/habit"

import type {
  Goal,
  CreateGoalData,
  UpdateGoalData,
  CreateMilestoneData,
  UpdateMilestoneData,
} from "@/lib/types/goal"

import type { Category, Task } from "@/lib/types/task"

export function useHabitsGoals() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lock = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [h, g, c, t] = await Promise.all([
        habitsApi.list(),
        goalsApi.list(),
        categoriesApi.list(),
        tasksApi.list(),
      ])

      setHabits(h)
      setGoals(g)
      setCategories(c)
      setTasks(t)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar hábitos e metas"
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useActivityRefresh(load)

  useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  async function execute(action: () => Promise<void>) {
    if (lock.current) return false

    lock.current = true
    setBusy(true)
    setError(null)

    try {
      await action()
      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível realizar a operação"
      )

      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function replaceHabit(habit: Habit) {
    setHabits((prev) =>
      prev.map((h) => h.id === habit.id ? habit : h)
    )
  }

  function replaceGoal(goal: Goal) {
    setGoals((prev) =>
      prev.map((g) => g.id === goal.id ? goal : g)
    )
  }

  function createHabit(data: CreateHabitData) {
    return execute(async () => {
      const habit = await habitsApi.create(data)
      setHabits((prev) => [habit, ...prev])
    })
  }

  function updateHabit(id: string, data: UpdateHabitData) {
    return execute(async () => {
      replaceHabit(await habitsApi.update(id, data))
    })
  }

  function deleteHabit(id: string) {
    return execute(async () => {
      await habitsApi.remove(id)
      setHabits((prev) => prev.filter((h) => h.id !== id))
    })
  }

  function logHabit(id: string, date: string, amount: number) {
    return execute(async () => {
      replaceHabit(await habitsApi.log(id, date, amount))
    })
  }

  function createGoal(data: CreateGoalData) {
    return execute(async () => {
      const goal = await goalsApi.create(data)
      setGoals((prev) => [goal, ...prev])
    })
  }

  function updateGoal(id: string, data: UpdateGoalData) {
    return execute(async () => {
      replaceGoal(await goalsApi.update(id, data))
    })
  }

  function deleteGoal(id: string) {
    return execute(async () => {
      await goalsApi.remove(id)
      setGoals((prev) => prev.filter((g) => g.id !== id))
    })
  }

  function toggleGoal(goal: Goal) {
    return execute(async () => {
      replaceGoal(
        await goalsApi.complete(goal.id, !goal.completedAt)
      )
    })
  }

  function createMilestone(id: string, data: CreateMilestoneData) {
    return execute(async () => {
      replaceGoal(await goalsApi.createMilestone(id, data))
    })
  }

  function updateMilestone(
    id: string,
    milestoneId: string,
    data: UpdateMilestoneData
  ) {
    return execute(async () => {
      replaceGoal(
        await goalsApi.updateMilestone(id, milestoneId, data)
      )
    })
  }

  function deleteMilestone(id: string, milestoneId: string) {
    return execute(async () => {
      replaceGoal(
        await goalsApi.removeMilestone(id, milestoneId)
      )
    })
  }

  return {
    habits,
    goals,
    categories,
    tasks,
    loading,
    busy,
    error,
    reload: load,
    createHabit,
    updateHabit,
    deleteHabit,
    logHabit,
    createGoal,
    updateGoal,
    deleteGoal,
    toggleGoal,
    createMilestone,
    updateMilestone,
    deleteMilestone,
  }
}
"use client"

import { useActivityRefresh } from "./use-activity-refresh"
import { useState, useEffect, useCallback } from "react"
import { tasksApi } from "@/lib/api/tasks"
import { categoriesApi } from "@/lib/api/categories"

import type {
  Task,
  Category,
  CreateTaskData,
  UpdateTaskData,
} from "@/lib/types/task"

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [tasksData, categoriesData] = await Promise.all([
        tasksApi.list(),
        categoriesApi.list(),
      ])

      setTasks(tasksData)
      setCategories(categoriesData)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar tarefas"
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

  async function execute<T>(action: () => Promise<T>) {
    try {
      setError(null)
      return await action()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível realizar a operação"
      )
      throw err
    }
  }

  async function createTask(data: CreateTaskData) {
    return execute(async () => {
      const task = await tasksApi.create(data)
      setTasks((previous) => [task, ...previous])
      return task
    })
  }

  async function updateTask(id: string, data: UpdateTaskData) {
    return execute(async () => {
      const updated = await tasksApi.update(id, data)

      setTasks((previous) =>
        previous.map((task) =>
          task.id === id ? updated : task
        )
      )

      return updated
    })
  }

  async function toggleTask(task: Task) {
    return execute(async () => {
      const updated = await tasksApi.complete(
        task.id,
        task.status !== "COMPLETED"
      )

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? updated : item
        )
      )
    })
  }

  async function deleteTask(id: string) {
    return execute(async () => {
      await tasksApi.remove(id)

      setTasks((previous) =>
        previous.filter((task) => task.id !== id)
      )
    })
  }

  async function createSubtask(taskId: string, title: string) {
    return execute(async () => {
      const subtask = await tasksApi.createSubtask(
        taskId,
        { title }
      )

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId
            ? { ...task, subtasks: [...task.subtasks, subtask] }
            : task
        )
      )
    })
  }

  async function toggleSubtask(taskId: string, subtaskId: string) {
    const task = tasks.find((item) => item.id === taskId)
    const subtask = task?.subtasks.find(
      (item) => item.id === subtaskId
    )

    if (!subtask) return

    return execute(async () => {
      const updated = await tasksApi.updateSubtask(
        taskId,
        subtaskId,
        { completed: !subtask.completedAt }
      )

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: task.subtasks.map((item) =>
                  item.id === subtaskId ? updated : item
                ),
              }
            : task
        )
      )
    })
  }

  async function deleteSubtask(taskId: string, subtaskId: string) {
    return execute(async () => {
      await tasksApi.removeSubtask(taskId, subtaskId)

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: task.subtasks.filter(
                  (item) => item.id !== subtaskId
                ),
              }
            : task
        )
      )
    })
  }

  return {
    tasks,
    categories,
    loading,
    error,
    reload: load,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
  }
}
import { apiFetch } from "./client"

import type {
  Task,
  Subtask,
  CreateTaskData,
  UpdateTaskData,
} from "@/lib/types/task"

export const tasksApi = {
  list: () => apiFetch<Task[]>("/tasks"),
  history: (history: "completed" | "archived", q: string, after?: string) => {
    const query = new URLSearchParams({ history, q, limit: "25" })
    if (after) query.set("after", after)
    return apiFetch<Task[]>(`/tasks?${query}`)
  },

  get: (id: string) =>
    apiFetch<Task>(`/tasks/${id}`),

  create: (data: CreateTaskData) =>
    apiFetch<Task>("/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateTaskData) =>
    apiFetch<Task>(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  complete: (id: string, completed: boolean) =>
    apiFetch<Task>(`/tasks/${id}/complete`, {
      method: "PATCH",
      body: JSON.stringify({ completed }),
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(`/tasks/${id}`, {
      method: "DELETE",
    }),

  createSubtask: (
    taskId: string,
    data: { title: string; estimatedMinutes?: number }
  ) =>
    apiFetch<Subtask>(`/tasks/${taskId}/subtasks`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateSubtask: (
    taskId: string,
    subtaskId: string,
    data: {
      title?: string
      completed?: boolean
      position?: number
      estimatedMinutes?: number | null
    }
  ) =>
    apiFetch<Subtask>(
      `/tasks/${taskId}/subtasks/${subtaskId}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      }
    ),

  removeSubtask: (taskId: string, subtaskId: string) =>
    apiFetch<{ success: boolean }>(
      `/tasks/${taskId}/subtasks/${subtaskId}`,
      { method: "DELETE" }
    ),
}
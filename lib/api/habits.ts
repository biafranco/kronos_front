import { apiFetch } from "./client"
import type {
  Habit,
  CreateHabitData,
  UpdateHabitData,
} from "@/lib/types/habit"

export const habitsApi = {
  list: () =>
    apiFetch<Habit[]>("/habits"),

  get: (id: string) =>
    apiFetch<Habit>(`/habits/${id}`),

  create: (data: CreateHabitData) =>
    apiFetch<Habit>("/habits", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateHabitData) =>
    apiFetch<Habit>(`/habits/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  log: (id: string, date: string, amount: number) =>
    apiFetch<Habit>(`/habits/${id}/logs/${date}`, {
      method: "PUT",
      body: JSON.stringify({ amount }),
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(`/habits/${id}`, {
      method: "DELETE",
    }),
}
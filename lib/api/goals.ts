import { apiFetch } from "./client"
import type {
  Goal,
  CreateGoalData,
  UpdateGoalData,
  CreateMilestoneData,
  UpdateMilestoneData,
} from "@/lib/types/goal"

export const goalsApi = {
  list: () =>
    apiFetch<Goal[]>("/goals"),

  get: (id: string) =>
    apiFetch<Goal>(`/goals/${id}`),

  create: (data: CreateGoalData) =>
    apiFetch<Goal>("/goals", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateGoalData) =>
    apiFetch<Goal>(`/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  complete: (id: string, completed: boolean) =>
    apiFetch<Goal>(`/goals/${id}/complete`, {
      method: "PATCH",
      body: JSON.stringify({ completed }),
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(`/goals/${id}`, {
      method: "DELETE",
    }),

  createMilestone: (
    id: string,
    data: CreateMilestoneData
  ) =>
    apiFetch<Goal>(`/goals/${id}/milestones`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateMilestone: (
    id: string,
    milestoneId: string,
    data: UpdateMilestoneData
  ) =>
    apiFetch<Goal>(
      `/goals/${id}/milestones/${milestoneId}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      }
    ),

  removeMilestone: (
    id: string,
    milestoneId: string
  ) =>
    apiFetch<Goal>(
      `/goals/${id}/milestones/${milestoneId}`,
      {
        method: "DELETE",
      }
    ),
}
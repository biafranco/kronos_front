import { apiFetch } from "./client"

import type {
  FocusSession,
  CreateFocusSessionData,
} from "@/lib/types/focus"

export const focusApi = {
  list: (after?: string) =>
    apiFetch<FocusSession[]>(`/focus/sessions${after ? `?after=${encodeURIComponent(after)}` : ""}`),

  active: () =>
    apiFetch<FocusSession | null>("/focus/active"),

  create: (data: CreateFocusSessionData) =>
    apiFetch<FocusSession>("/focus/sessions", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  resume: (id: string) =>
    apiFetch<FocusSession>(
      `/focus/sessions/${id}/resume`,
      { method: "PATCH" }
    ),

  pause: (id: string) =>
    apiFetch<FocusSession>(
      `/focus/sessions/${id}/pause`,
      { method: "PATCH" }
    ),

  complete: (id: string) =>
    apiFetch<FocusSession>(
      `/focus/sessions/${id}/complete`,
      { method: "PATCH" }
    ),

  cancel: (id: string) =>
    apiFetch<FocusSession>(
      `/focus/sessions/${id}/cancel`,
      { method: "PATCH" }
    ),
}
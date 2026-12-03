import { apiFetch } from "./client"

import type {
  Event,
  CreateEventData,
  UpdateEventData,
} from "@/lib/types/calendar"

export const eventsApi = {
  list: () =>
    apiFetch<Event[]>("/events"),

  get: (id: string) =>
    apiFetch<Event>(`/events/${id}`),

  create: (data: CreateEventData) =>
    apiFetch<Event>("/events", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: UpdateEventData,
  ) =>
    apiFetch<Event>(`/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(
      `/events/${id}`,
      { method: "DELETE" },
    ),
}
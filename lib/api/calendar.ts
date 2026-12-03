import { apiFetch } from "./client"

import type {
  CalendarResponse,
  CalendarEntry,
  CreateCalendarEntryData,
  UpdateCalendarEntryData,
} from "@/lib/types/calendar"

export const calendarApi = {
  list: (from: string, to: string) =>
    apiFetch<CalendarResponse>(
      `/calendar?from=${from}&to=${to}`,
    ),

  createEntry: (
    data: CreateCalendarEntryData,
  ) =>
    apiFetch<CalendarEntry>(
      "/calendar/entries",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    ),

  updateEntry: (
    id: string,
    data: UpdateCalendarEntryData,
  ) =>
    apiFetch<CalendarEntry>(
      `/calendar/entries/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    ),

  removeEntry: (id: string) =>
    apiFetch<{ success: boolean }>(
      `/calendar/entries/${id}`,
      { method: "DELETE" },
    ),
}
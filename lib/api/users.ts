import { apiFetch } from "./client"
import type { UserPreferences } from "@/lib/types/user"

export const usersApi = {
  updatePreferences: (data: {
    discoverableByEmail?: boolean
    dailyWorkloadLimitMinutes?: number | null
  }) =>
    apiFetch<UserPreferences>("/users/me/preferences", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
}
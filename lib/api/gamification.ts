import { apiFetch } from "./client"

import type {
  GamificationOverview,
  ExperienceLog,
} from "@/lib/types/gamification"

export const gamificationApi = {
  overview() {
    return apiFetch<GamificationOverview>(
      "/gamification/overview"
    )
  },

  experience(after?: string) {
    return apiFetch<ExperienceLog[]>(
      `/gamification/experience${after ? `?after=${encodeURIComponent(after)}` : ""}`
    )
  },
}
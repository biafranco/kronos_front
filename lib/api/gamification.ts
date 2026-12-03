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

  experience() {
    return apiFetch<ExperienceLog[]>(
      "/gamification/experience"
    )
  },
}
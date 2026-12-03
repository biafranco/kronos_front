import { apiFetch } from "./client";
import type {
  OnboardingData,
  User,
} from "@/lib/types/user";

export function completeOnboarding(data: OnboardingData) {
  return apiFetch<User>("/onboarding", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
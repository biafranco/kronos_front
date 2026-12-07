export type MainObjective =
  | "STUDY"
  | "WORK"
  | "HEALTH"
  | "PERSONAL"
  | "PROJECTS";

export type OrganizationChallenge =
  | "FORGET"
  | "PRIORITIZE"
  | "CAPTURE"
  | "LARGE"
  | "ROUTINE"
  | "MULTITASK";

export type OrganizationStyle =
  | "VISUAL"
  | "SIMPLE"
  | "DETAILED";

export interface OnboardingData {
  mainObjective: MainObjective;
  challenges: OrganizationChallenge[];
  organizationStyle: OrganizationStyle;
  dailyAvailabilityMinutes: number;
}

export interface UserPreferences {
  id: string;
  userId: string;
  mainObjective: MainObjective | null;
  challenges: OrganizationChallenge[];
  organizationStyle: OrganizationStyle | null;
  dailyAvailabilityMinutes: number | null;
  dailyWorkloadLimitMinutes: number | null;
  theme: "SYSTEM" | "LIGHT" | "DARK";
  notificationsEnabled: boolean;
  socialNotifications: boolean;
  aiEnabled: boolean;
  shareStats: boolean;
  discoverableByEmail: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  timezone: string;
  onboardedAt: string | null;
  preferences: UserPreferences | null;
}
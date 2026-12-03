export type AIRole = "USER" | "ASSISTANT";

export type SuggestionType =
  | "DECOMPOSITION"
  | "PRIORITIZATION"
  | "DAILY_PLAN"
  | "WEEKLY_PLAN"
  | "INSIGHT"
  | "NEXT_ACTION"
  | "RESCHEDULE"
  | "CREATE_ACTIVITY"
  | "ONBOARDING";

export type SuggestionStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED";

export interface AISuggestion {
  id: string;
  type: SuggestionType;
  status: SuggestionStatus;
  title: string;
  reason: string;
  payload: Record<string, unknown>;
  taskId: string | null;
  evidence?: { warnings?: string[]; labels?: string[]; originalPeriod?: { startsAt: string; endsAt: string } } | null;
  expiresAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AIMessage {
  id: string;
  role: AIRole;
  content: string;
  createdAt: string;
  conversationId: string;
  suggestions?: AISuggestion[];
}

export interface AIConversation {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  messages?: AIMessage[];
}

export interface SendMessageResponse {
  userMessage: AIMessage;
  assistantMessage: AIMessage;
  activityCreated?: boolean;
}
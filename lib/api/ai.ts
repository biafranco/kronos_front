import { apiFetch } from "./client";

import type {
  AIConversation,
  AISuggestion,
  SendMessageResponse,
} from "@/lib/types/ai";

export const aiApi = {
  listConversations(after?: string) {
    return apiFetch<AIConversation[]>(
      `/ai/conversations?limit=30${after ? `&after=${encodeURIComponent(after)}` : ""}`
    );
  },

  createConversation(title?: string) {
    return apiFetch<AIConversation>(
      "/ai/conversations",
      {
        method: "POST",
        body: JSON.stringify({ title }),
      }
    );
  },

  getConversation(id: string) {
    return apiFetch<AIConversation>(
      `/ai/conversations/${id}`
    );
  },

  removeConversation(id: string) {
    return apiFetch<{ deleted: boolean }>(
      `/ai/conversations/${id}`,
      { method: "DELETE" }
    );
  },

  sendMessage(id: string, content: string, requestId: string) {
    return apiFetch<SendMessageResponse>(
      `/ai/conversations/${id}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content, requestId }),
      }
    );
  },

  resolveSuggestion(id: string, decision: "accept" | "reject") {
    return apiFetch<AISuggestion>(`/ai/suggestions/${id}/${decision}`, { method: "POST" });
  },

  generateDashboardSuggestions() {
    return apiFetch<AISuggestion[]>("/ai/suggestions/dashboard", { method: "POST" });
  },

  listDashboardSuggestions() {
    return apiFetch<AISuggestion[]>("/ai/suggestions/dashboard");
  },
};
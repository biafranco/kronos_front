import { apiFetch } from "./client"

export type WhatsAppConnection = {
  available: boolean
  linked: boolean
  phone: string | null
  verifiedAt: string | null
  pendingUntil: string | null
}

export type WhatsAppLinkCode = { code: string; expiresAt: string; testNumber: string }
export type WhatsAppHistoryItem = { id: string; inbound: boolean; content: string; createdAt: string }

export const whatsappApi = {
  connection: () => apiFetch<WhatsAppConnection>("/whatsapp/connection"),
  history: () => apiFetch<WhatsAppHistoryItem[]>("/whatsapp/history"),
  generate: (phone: string) => apiFetch<WhatsAppLinkCode>("/whatsapp/connection/code", {
    method: "POST", body: JSON.stringify({ phone }),
  }),
  unlink: () => apiFetch<{ linked: false }>("/whatsapp/connection", { method: "DELETE" }),
}

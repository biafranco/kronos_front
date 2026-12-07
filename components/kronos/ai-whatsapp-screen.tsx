"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, Sparkles, MessageCircle, Plus, Trash2, History, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { WhatsAppPanel } from "./whatsapp-panel";
import { AISuggestionCard } from "./ai-suggestion-card";
import { useAuth } from "@/components/providers/auth-provider";
import { useAI } from "@/hooks/use-ai";

const quickSuggestions = [
  "Planejar meu dia",
  "Organizar minha semana",
  "Reorganizar minha agenda",
  "Priorizar minhas tarefas",
  "Criar rotina de estudos",
  "Planejar meu projeto",
];

export function AIWhatsAppScreen() {
  const ai = useAI();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"ai" | "whatsapp">("ai");
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const busy = ai.loading || ai.sending;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ai.messages, ai.sending, activeTab]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || busy || pending) return;
    setPending(text);
    const success = await ai.sendMessage(text);
    if (success) setInput("");
    setPending(null);
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-5 pt-5 pb-3 flex items-center gap-3 shrink-0">
        <div className="size-9 rounded-xl bg-primary/20 flex items-center justify-center">
          <Bot className="size-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold text-foreground">IA Kronos</h1>
          <p className="text-xs text-muted-foreground truncate">Seu assistente de organização</p>
        </div>
        <button type="button" aria-label="Histórico de conversas" aria-expanded={showHistory} disabled={busy} onClick={() => { setActiveTab("ai"); setShowHistory(v => !v); }} className="p-2 rounded-xl bg-muted disabled:opacity-50"><History className="size-4" /></button>
        <button type="button" aria-label="Nova conversa" disabled={busy} onClick={() => { ai.newConversation(); setInput(""); setShowHistory(false); setActiveTab("ai"); }} className="p-2 rounded-xl bg-primary text-primary-foreground disabled:opacity-50"><Plus className="size-4" /></button>
      </div>
      <div className="px-5 mb-3 shrink-0">
        <div className="flex bg-muted rounded-xl p-1 gap-1">
          {(["ai", "whatsapp"] as const).map(tab => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={cn("flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5", activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}>
              {tab === "ai" ? <Sparkles className="size-3" /> : <MessageCircle className="size-3" />}{tab === "ai" ? "Assistente IA" : "WhatsApp"}
            </button>
          ))}
        </div>
      </div>
      {activeTab === "ai" ? <>
        {showHistory && <div className="mx-5 mb-3 border border-border rounded-xl bg-card p-3 max-h-48 overflow-y-auto shrink-0">
          <p className="text-xs font-semibold mb-2">Conversas anteriores</p>
          {!ai.conversations.length && <p className="text-xs text-muted-foreground">Nenhuma conversa encontrada.</p>}
          {ai.conversations.map(conversation => <div key={conversation.id} className={cn("flex items-center gap-2 rounded-lg", ai.conversationId === conversation.id && "bg-muted")}>
            <button type="button" disabled={busy} onClick={async () => { await ai.selectConversation(conversation.id); setShowHistory(false); setInput(""); }} className="flex-1 min-w-0 truncate text-left p-2 text-xs">{conversation.title || "Nova conversa"}</button>
            <button type="button" aria-label="Excluir conversa" disabled={busy} onClick={async () => { if (window.confirm("Excluir esta conversa do histórico?")) await ai.removeConversation(conversation.id); }} className="p-2 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></button>
          </div>)}
          {ai.moreConversations && (
            <button type="button" className="p-2 text-xs underline" disabled={busy} onClick={() => void ai.loadMoreConversations()}>
              Carregar mais conversas
            </button>
          )}
        </div>}
        <div className="px-5 mb-2 flex gap-2 overflow-x-auto pb-1 shrink-0">
          {quickSuggestions.map(s => <button key={s} type="button" disabled={busy} onClick={() => setInput(s)} className="px-3 py-1.5 rounded-full bg-card border border-border text-xs text-muted-foreground whitespace-nowrap disabled:opacity-50">{s}</button>)}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-2 flex flex-col gap-3" aria-live="polite">
          {ai.loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Carregando conversas...</div> : !ai.messages.length && !pending && <div className="rounded-2xl bg-card border border-border p-4 text-sm">Como posso ajudar você a organizar sua rotina hoje?</div>}
          {ai.messages.map(msg => <div key={msg.id} className={cn("flex", msg.role === "USER" ? "justify-end" : "justify-start")}>
            {msg.role === "ASSISTANT" && <div className="size-6 rounded-full bg-primary/20 flex items-center justify-center mr-2 mt-1 shrink-0"><Bot className="size-3 text-primary" /></div>}
            <div className={cn("max-w-[85%] min-w-0 rounded-2xl px-4 py-3", msg.role === "USER" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border text-foreground rounded-tl-sm")}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
              {msg.suggestions?.map(suggestion => <AISuggestionCard
                key={suggestion.id}
                suggestion={suggestion}
                timezone={user?.timezone ?? "America/Sao_Paulo"}
                aiEnabled={user?.preferences?.aiEnabled}
                disabled={busy}
                onResolved={ai.updateSuggestion}
              />)}
            </div>
          </div>)}
          {pending && <div className="self-end max-w-[85%] rounded-2xl bg-primary text-primary-foreground px-4 py-3 text-sm whitespace-pre-wrap break-words">{pending}</div>}
          {ai.sending && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Analisando sua solicitação...</div>}
          {ai.error && <div role="alert" className="rounded-xl border border-destructive/30 p-3 text-xs text-destructive break-words">{ai.error}</div>}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={e => { e.preventDefault(); void sendMessage(); }} className="px-5 pb-4 pt-2 shrink-0">
          <div className="flex items-center gap-2 bg-card border border-border rounded-2xl px-4 py-2">
            <input value={input} onChange={e => setInput(e.target.value)} disabled={busy} maxLength={4000} placeholder="Pergunte algo para a IA..." aria-label="Mensagem" className="flex-1 min-w-0 bg-transparent text-sm outline-none py-1" />
            <button type="submit" aria-label="Enviar mensagem" disabled={busy || !input.trim()} className="size-8 rounded-xl flex items-center justify-center bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-3.5" /></button>
          </div>
        </form>
      </> : <WhatsAppPanel />}
    </div>
  );
}

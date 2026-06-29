"use client"

import { useState, useRef, useEffect } from "react"
import { Send, Bot, Sparkles, MessageCircle, Calendar, Target, Repeat } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Message = {
  id: number
  role: "user" | "ai"
  content: string
  type?: "suggestion" | "action" | "plan"
  actions?: { label: string; type: "task" | "event" | "habit" | "goal" }[]
}

const initialMessages: Message[] = [
  {
    id: 1,
    role: "ai",
    content: "Olá, Lucas! Sou a IA do Kronos. Posso te ajudar a organizar sua rotina, criar tarefas, planejar sua semana e muito mais. O que você precisa hoje?",
  },
  {
    id: 2,
    role: "user",
    content: "Me ajuda a organizar minha semana. Tenho que entregar o TCC na sexta.",
  },
  {
    id: 3,
    role: "ai",
    content: "Entendido! Analisei sua agenda e as tarefas do TCC. Aqui está um plano para esta semana:",
    type: "plan",
    actions: [
      { label: "Seg: Revisar introdução + metodologia", type: "task" },
      { label: "Ter: Organizar resultados e discussão", type: "task" },
      { label: "Qua: Criar poster de apresentação", type: "task" },
      { label: "Qui: Revisão completa com orientador", type: "event" },
      { label: "Sex: Envio final — deadline 23:59", type: "goal" },
    ],
  },
]

const quickSuggestions = [
  "Organizar minha semana",
  "Priorizar minhas tarefas",
  "Criar rotina de estudos",
  "Planejar meu projeto",
]

const aiResponses: Record<string, Message> = {
  "organizar": {
    id: 0, role: "ai",
    content: "Vou analisar suas tarefas e agenda atual. Identifiquei 3 blocos livres amanhã: 9h–11h, 14h–16h e 20h–21h. Posso alocar suas tarefas prioritárias nesses horários. Deseja que eu faça isso automaticamente?",
    type: "suggestion",
    actions: [{ label: "Sim, organizar automaticamente", type: "task" }, { label: "Mostrar sugestão primeiro", type: "event" }]
  },
  "priorizar": {
    id: 0, role: "ai",
    content: "Analisando urgência, impacto e prazo das suas tarefas:\n\n🔴 Alta: Criar poster do TCC (prazo: amanhã)\n🟡 Média: Enviar relatório (prazo: hoje 18h)\n🟢 Baixa: Comprar material (sem urgência)",
    type: "suggestion",
  },
  "rotina": {
    id: 0, role: "ai",
    content: "Criei uma rotina de estudos personalizada para você:",
    type: "plan",
    actions: [
      { label: "07:00 — Revisão rápida de notas (20min)", type: "habit" },
      { label: "09:00–11:00 — Bloco de estudo profundo", type: "task" },
      { label: "15:00–17:00 — Leitura e pesquisa", type: "task" },
      { label: "21:00 — Revisão do dia e preparação amanhã", type: "habit" },
    ],
  },
}

const typeConfig = {
  task: { color: "bg-[oklch(0.65_0.16_155/20%)] text-[oklch(0.65_0.16_155)]", icon: "✅" },
  event: { color: "bg-[oklch(0.62_0.18_230/20%)] text-[oklch(0.62_0.18_230)]", icon: "📅" },
  habit: { color: "bg-[oklch(0.70_0.18_55/20%)] text-[oklch(0.70_0.18_55)]", icon: "🔁" },
  goal: { color: "bg-[oklch(0.65_0.20_300/20%)] text-[oklch(0.65_0.20_300)]", icon: "🎯" },
}

const waTabs = ["Assistente IA", "WhatsApp"] as const
type WaTab = typeof waTabs[number]

const waMessages = [
  { id: 1, from: "user", text: "Lembrar de estudar cálculo amanhã às 20h", time: "14:32" },
  { id: 2, from: "bot", text: "✅ Tarefa criada!\n\n📝 Estudar Cálculo\n🕗 Amanhã, 22 Jun às 20:00\n📂 Categoria: Estudo\n\nAdicionado ao seu dashboard e calendário!", time: "14:32" },
  { id: 3, from: "user", text: "Criar hábito: beber 2L de água todo dia", time: "14:45" },
  { id: 4, from: "bot", text: "💧 Hábito configurado!\n\nBeber 2L de Água\n⏰ Lembretes: 9h, 13h, 17h, 21h\n🔥 Streak atual: 12 dias\n\nContinue assim, Lucas!", time: "14:45" },
  { id: 5, from: "user", text: "Agendar reunião segunda às 14h", time: "15:10" },
  { id: 6, from: "bot", text: "📅 Evento criado!\n\nReuniãoo\n📆 Segunda-feira, 23 Jun às 14:00\n\nAdicionado ao calendário. Lembrete 30 min antes!", time: "15:10" },
]

export function AIWhatsAppScreen() {
  const [activeTab, setActiveTab] = useState<WaTab>("Assistente IA")
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState("")
  const [waInput, setWaInput] = useState("")
  const [waMessages2, setWaMessages2] = useState(waMessages)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, waMessages2])

  function sendMessage() {
    if (!input.trim()) return
    const userMsg: Message = { id: Date.now(), role: "user", content: input }
    const lower = input.toLowerCase()
    let aiResp: Message = {
      id: Date.now() + 1,
      role: "ai",
      content: "Entendido! Estou analisando sua solicitação e gerando um plano personalizado para você com base nas suas tarefas e rotina atual.",
    }
    for (const key of Object.keys(aiResponses)) {
      if (lower.includes(key)) {
        aiResp = { ...aiResponses[key], id: Date.now() + 1 }
        break
      }
    }
    setMessages((m) => [...m, userMsg, aiResp])
    setInput("")
  }

  function sendWa() {
    if (!waInput.trim()) return
    const newMsg = { id: Date.now(), from: "user" as const, text: waInput, time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }
    const botResp = {
      id: Date.now() + 1, from: "bot" as const,
      text: "✅ Entendido! Classifiquei como tarefa e adicionei ao seu dashboard e calendário. Deseja adicionar um lembrete?",
      time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    }
    setWaMessages2((m) => [...m, newMsg, botResp])
    setWaInput("")
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center gap-3 flex-shrink-0">
        <div className="size-9 rounded-xl bg-primary/20 flex items-center justify-center">
          <Bot className="size-4 text-primary" />
        </div>
        <div>
          <h1 className="text-base font-bold text-foreground">IA Kronos</h1>
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-[oklch(0.65_0.16_155)]" />
            <p className="text-xs text-muted-foreground">Online agora</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-5 mb-3 flex-shrink-0">
        <div className="flex bg-muted rounded-xl p-1 gap-1">
          {waTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5",
                activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              {tab === "Assistente IA" ? <Sparkles className="size-3" /> : <MessageCircle className="size-3" />}
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* AI Tab */}
      {activeTab === "Assistente IA" && (
        <>
          {/* Quick suggestions */}
          <div className="px-5 mb-2 flex gap-2 overflow-x-auto scrollbar-hide pb-1 flex-shrink-0">
            {quickSuggestions.map((s) => (
              <button
                key={s}
                onClick={() => { setInput(s); }}
                className="px-3 py-1.5 rounded-full bg-card border border-border text-xs text-muted-foreground whitespace-nowrap hover:border-primary/30 hover:text-foreground transition-all"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-2 flex flex-col gap-3">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                {msg.role === "ai" && (
                  <div className="size-6 rounded-full bg-primary/20 flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                    <Bot className="size-3 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-card border border-border text-foreground rounded-tl-sm"
                  )}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</p>
                  {msg.actions && (
                    <div className="mt-3 flex flex-col gap-1.5">
                      {msg.actions.map((action, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="text-sm">{typeConfig[action.type].icon}</span>
                          <Badge className={cn("text-xs rounded-full border-none px-2 py-0.5 text-left font-normal", typeConfig[action.type].color)}>
                            {action.label}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  {msg.type === "plan" && (
                    <button className="mt-3 w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">
                      Aceitar plano
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="px-5 pb-4 pt-2 flex-shrink-0">
            <div className="flex items-center gap-2 bg-card border border-border rounded-2xl px-4 py-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Pergunte algo para a IA..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none py-1"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center transition-all",
                  input.trim() ? "bg-primary" : "bg-muted"
                )}
              >
                <Send className="size-3.5 text-primary-foreground" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* WhatsApp Tab */}
      {activeTab === "WhatsApp" && (
        <>
          {/* Info banner */}
          <div className="px-5 mb-3 flex-shrink-0">
            <div className="bg-[oklch(0.65_0.16_155/10%)] border border-[oklch(0.65_0.16_155/25%)] rounded-2xl p-3 flex items-start gap-2">
              <MessageCircle className="size-4 text-[oklch(0.65_0.16_155)] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[oklch(0.65_0.16_155)]">Kronos no WhatsApp</p>
                <p className="text-xs text-muted-foreground mt-0.5">Envie mensagens e o bot classifica automaticamente como tarefa, hábito, evento ou meta.</p>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="px-5 mb-3 flex gap-3 flex-wrap flex-shrink-0">
            {[
              { icon: "✅", label: "Tarefa", color: "text-[oklch(0.65_0.16_155)]" },
              { icon: "📅", label: "Evento", color: "text-[oklch(0.62_0.18_230)]" },
              { icon: "🔁", label: "Hábito", color: "text-[oklch(0.70_0.18_55)]" },
              { icon: "🎯", label: "Meta", color: "text-[oklch(0.65_0.20_300)]" },
            ].map(({ icon, label, color }) => (
              <div key={label} className="flex items-center gap-1">
                <span className="text-xs">{icon}</span>
                <span className={cn("text-xs font-medium", color)}>{label}</span>
              </div>
            ))}
          </div>

          {/* WA Messages */}
          <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-2 flex flex-col gap-3">
            {waMessages2.map((msg) => (
              <div key={msg.id} className={cn("flex", msg.from === "user" ? "justify-end" : "justify-start")}>
                {msg.from === "bot" && (
                  <div className="size-6 rounded-full bg-[oklch(0.65_0.16_155/20%)] flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                    <span className="text-xs">K</span>
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3",
                    msg.from === "user"
                      ? "bg-[oklch(0.65_0.16_155)] text-white rounded-tr-sm"
                      : "bg-card border border-border text-foreground rounded-tl-sm"
                  )}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>
                  <p className="text-xs mt-1 opacity-60">{msg.time}</p>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* WA Input */}
          <div className="px-5 pb-4 pt-2 flex-shrink-0">
            <div className="flex items-center gap-2 bg-card border border-border rounded-2xl px-4 py-2">
              <input
                value={waInput}
                onChange={(e) => setWaInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendWa()}
                placeholder={`"Criar tarefa: estudar amanhã às 8h"`}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none py-1"
              />
              <button
                onClick={sendWa}
                disabled={!waInput.trim()}
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center transition-all",
                  waInput.trim() ? "bg-[oklch(0.65_0.16_155)]" : "bg-muted"
                )}
              >
                <Send className="size-3.5 text-white" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

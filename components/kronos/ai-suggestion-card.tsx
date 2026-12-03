"use client"

import { useEffect, useRef, useState } from "react"
import { Sparkles } from "lucide-react"
import { notifyActivityChanged } from "@/hooks/use-activity-refresh"
import { aiApi } from "@/lib/api/ai"
import type { AISuggestion } from "@/lib/types/ai"

const priorities = { HIGH: "Alta", MEDIUM: "Média", LOW: "Baixa" }
const activities = { task: "Tarefa", goal: "Meta", event: "Evento", habit: "Hábito" }
const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]
const information = ["INSIGHT", "NEXT_ACTION", "ONBOARDING"]

export function suggestionPreview(suggestion: AISuggestion, timezone: string): string[] | null {
  const { type, payload, evidence } = suggestion
  const labels = evidence?.labels ?? []
  const timestamp = (value: unknown) => {
    if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return ""
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/")
    return new Date(value).toLocaleString("pt-BR", { timeZone: timezone, dateStyle: "short", timeStyle: "short" })
  }
  const period = (value: Record<string, unknown>) => {
    const start = timestamp(value.startsAt)
    const end = timestamp(value.endsAt)
    return start && end ? `${start} até ${end}` : ""
  }
  const text = (value: unknown) => typeof value === "string" ? value : ""
  const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" ? value as Record<string, unknown> : {}
  const clock = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`

  if (information.includes(type)) return []
  if (!evidence || !payload || payload.categoryId) return null

  switch (type) {
    case "PRIORITIZATION": {
      const priority = priorities[text(payload.priority) as keyof typeof priorities]
      return labels[0] && priority ? [`${labels[0]} · Prioridade ${priority.toLowerCase()}`] : null
    }
    case "DECOMPOSITION": {
      if (!labels[0] || !Array.isArray(payload.subtasks) || !payload.subtasks.length) return null
      return [labels[0], ...payload.subtasks.map((value, index) => {
        const { title, estimatedMinutes } = record(value)
        return `${index + 1}. ${text(title)}${estimatedMinutes ? ` · ${estimatedMinutes} min` : ""}`
      })]
    }
    case "DAILY_PLAN":
    case "WEEKLY_PLAN":
      if (!Array.isArray(payload.blocks) || !payload.blocks.length || labels.length !== payload.blocks.length) return null
      return payload.blocks.map((value, index) => `${labels[index]} · ${period(record(value))}`)
    case "RESCHEDULE":
      if (!labels[0] || !evidence.originalPeriod || !period(payload)) return null
      return [labels[0], `Horário atual · ${period(evidence.originalPeriod)}`, `Novo horário · ${period(payload)}`]
    case "CREATE_ACTIVITY": {
      const activity = activities[text(payload.kind) as keyof typeof activities]
      const name = text(payload.title) || text(payload.name)
      if (!activity || !name) return null
      const schedule = Array.isArray(payload.schedules) ? payload.schedules.map(value => {
        const { minuteOfDay, durationMinutes } = record(value)
        return `${clock(Number(minuteOfDay))} · ${durationMinutes} min`
      }) : []
      const days = Array.isArray(payload.weekdays) ? payload.weekdays.map(day => weekdays[day]).join(", ") : ""
      const priority = priorities[text(payload.priority) as keyof typeof priorities]
      return [
        `${activity} · ${name}`,
        text(payload.description),
        payload.dueAt && `Prazo · ${timestamp(payload.dueAt)}`,
        priority && `Prioridade · ${priority}`,
        payload.estimatedMinutes && `Duração estimada · ${payload.estimatedMinutes} min`,
        period(payload),
        payload.allDay && "Dia inteiro",
        text(payload.location),
        days && `Dias · ${days}`,
        payload.startDate && `Início · ${timestamp(payload.startDate)}`,
        payload.endDate && `Fim · ${timestamp(payload.endDate)}`,
        (payload.targetAmount || payload.unit) && `Quantidade por dia · ${payload.targetAmount ?? 1} ${text(payload.unit)}`,
        ...schedule,
      ].filter((line): line is string => typeof line === "string" && Boolean(line))
    }
    default:
      return null
  }
}

export function AISuggestionCard({ suggestion, timezone, disabled, aiEnabled = true, dashboard = false, onResolved }: {
  suggestion: AISuggestion
  timezone: string
  disabled?: boolean
  aiEnabled?: boolean
  dashboard?: boolean
  onResolved: (suggestion: AISuggestion) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(false)
  const [now, setNow] = useState(Date.now)
  const expiresAt = suggestion.expiresAt ? Date.parse(suggestion.expiresAt) : Infinity
  const status = suggestion.status === "PENDING" && expiresAt <= now ? "EXPIRED" : suggestion.status

  useEffect(() => {
    if (status !== "PENDING" || !Number.isFinite(expiresAt)) return

    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [expiresAt, status])
  const details = suggestionPreview(suggestion, timezone)
  const informational = information.includes(suggestion.type)
  const statusLabels = { ACCEPTED: "Aceita", REJECTED: "Rejeitada", EXPIRED: "Expirada" }
  const button = "rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"

  async function resolve(decision: "accept" | "reject") {
    if (request.current) return
    request.current = true
    setSaving(true)
    setError(null)
    try {
      const updated = await aiApi.resolveSuggestion(suggestion.id, decision)
      onResolved(updated)
      if (updated.status === "ACCEPTED" && !informational) notifyActivityChanged()
      setConfirming(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível atualizar a sugestão.")
    } finally {
      request.current = false
      setSaving(false)
    }
  }

  if (dashboard && (status !== "PENDING" || details === null)) return null

  return <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3">
    <div className="flex items-center gap-1.5 text-xs font-semibold">
      <Sparkles className="size-3 shrink-0 text-primary" />{suggestion.title}
    </div>
    <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">{suggestion.reason}</p>
    {!!details?.length && <ul className="mt-2 space-y-1 text-xs">
      {details.map((line, index) => <li key={index} className="whitespace-pre-wrap break-words">{line}</li>)}
    </ul>}
    {status === "ACCEPTED" && suggestion.evidence?.warnings?.map(warning =>
      <p key={warning} className="mt-1 text-xs text-muted-foreground">{warning}</p>
    )}
    {status !== "PENDING" ? <p role="status" className="mt-2 text-xs text-muted-foreground">{statusLabels[status]}</p> : <>
      {details === null && <p className="mt-2 text-xs text-muted-foreground">Gere uma nova sugestão para revisar esta ação.</p>}
      {confirming && <p className="mt-2 text-xs">Aplicar as alterações acima?</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {details !== null && aiEnabled && (confirming || informational
          ? <button type="button" disabled={disabled || saving} className={`${button} bg-primary text-primary-foreground`} onClick={() => void resolve("accept")}>
              {informational ? "Aceitar" : "Confirmar"}
            </button>
          : <button type="button" disabled={disabled || saving} className={`${button} bg-primary text-primary-foreground`} onClick={() => setConfirming(true)}>Aceitar</button>)}
        {confirming
          ? <button type="button" disabled={saving} className={`${button} bg-card`} onClick={() => setConfirming(false)}>Cancelar</button>
          : <button type="button" disabled={disabled || saving} className={`${button} bg-card`} onClick={() => void resolve("reject")}>Rejeitar</button>}
      </div>
      {saving && <p role="status" className="mt-2 text-xs text-muted-foreground">Salvando decisão…</p>}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </>}
  </div>
}

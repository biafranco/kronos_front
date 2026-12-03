"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { aiApi } from "@/lib/api/ai"
import type { AISuggestion } from "@/lib/types/ai"
import { AISuggestionCard, suggestionPreview } from "./ai-suggestion-card"

const limit = 3

export function DashboardAISuggestions({ timezone, activityRevision = 0 }: {
  timezone: string
  activityRevision?: number
}) {
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const request = useRef(false)
  const latest = useRef(0)
  const resolvedIds = useRef(new Set<string>())

  const update = useCallback((items: AISuggestion[]) => {
    const now = Date.now()
    setSuggestions(items.filter(item =>
      item.status === "PENDING" &&
      !resolvedIds.current.has(item.id) &&
      item.expiresAt && Date.parse(item.expiresAt) > now &&
      suggestionPreview(item, timezone) !== null
    ).slice(0, limit))
  }, [timezone])

  const refresh = useCallback(async () => {
    const version = ++latest.current
    try {
      const items = await aiApi.listDashboardSuggestions()
      if (latest.current === version) {
        update(items)
        setError(null)
      }
    } catch (error) {
      if (latest.current === version) {
        setError(error instanceof Error ? error.message : "Não foi possível carregar sugestões.")
      }
    } finally {
      if (latest.current === version) setLoading(false)
    }
  }, [update])

  useEffect(() => {
    const timer = setTimeout(refresh, 0)
    window.addEventListener("focus", refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("focus", refresh)
      latest.current += 1
    }
  }, [refresh, activityRevision])

  useEffect(() => {
    if (!suggestions.length) return
    const nextExpiry = Math.min(...suggestions.map(item => Date.parse(item.expiresAt!)))
    const timer = setTimeout(() => {
      const now = Date.now()
      setSuggestions(items => items.filter(item => Date.parse(item.expiresAt!) > now))
      void refresh()
    }, Math.max(0, nextExpiry - Date.now()))
    return () => clearTimeout(timer)
  }, [suggestions, refresh])

  async function generate() {
    if (request.current || suggestions.length >= limit) return
    request.current = true
    const version = ++latest.current
    setGenerating(true)
    setError(null)
    try {
      const items = await aiApi.generateDashboardSuggestions()
      if (latest.current === version) update(items)
      else await refresh()
    } catch (error) {
      if (latest.current === version) {
        setError(error instanceof Error ? error.message : "Não foi possível gerar sugestões.")
      }
    } finally {
      request.current = false
      setGenerating(false)
    }
  }

  function resolved(updated: AISuggestion) {
    resolvedIds.current.add(updated.id)
    setWarnings(updated.status === "ACCEPTED" ? updated.evidence?.warnings ?? [] : [])
    setSuggestions(items => items.filter(item => item.id !== updated.id))
    void refresh()
  }

  return <section className="rounded-2xl border border-border bg-card p-4">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">Sugestões da IA</h2>
      <button type="button" disabled={loading || generating || suggestions.length >= limit} className="text-xs text-primary disabled:opacity-50" onClick={() => void generate()}>
        {generating ? "Gerando…" : "Gerar sugestões"}
      </button>
    </div>
    <div aria-live="polite">
      {loading && <p className="mt-2 text-xs text-muted-foreground">Carregando sugestões…</p>}
      {!loading && !suggestions.length && !error && <p className="mt-2 text-xs text-muted-foreground">Nenhuma sugestão pendente.</p>}
      {warnings.map(warning => <p key={warning} className="mt-2 text-xs text-muted-foreground">{warning}</p>)}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
    {suggestions.map(suggestion => <AISuggestionCard
      key={suggestion.id}
      suggestion={suggestion}
      timezone={timezone}
      dashboard
      onResolved={resolved}
    />)}
  </section>
}

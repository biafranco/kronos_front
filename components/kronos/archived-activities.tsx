"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Feedback } from "@/components/ui/feedback"
import { apiFetch } from "@/lib/api/client"

interface ArchivedActivity {
  id: string
  title: string
  description: string | null
  archivedAt: string
}

const pageSize = 25

export function ArchivedActivities({ kind, timezone }: { kind: "habits" | "goals"; timezone: string }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [query, setQuery] = useState("")
  const [rows, setRows] = useState<ArchivedActivity[]>([])
  const [busy, setBusy] = useState(false)
  const [more, setMore] = useState(false)
  const [error, setError] = useState(false)
  const title = kind === "habits" ? "Hábitos arquivados" : "Metas arquivadas"

  async function load(search: string, after?: string) {
    setBusy(true)
    setError(false)
    const params = new URLSearchParams({ history: "archived", limit: String(pageSize), q: search })
    if (after) params.set("after", after)
    try {
      const page = await apiFetch<ArchivedActivity[]>(`/${kind}?${params}`)
      setRows(previous => after ? [...previous, ...page] : page)
      setMore(page.length === pageSize)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return <section aria-label={title} aria-busy={busy} className="mx-4 my-3 rounded-xl border border-border p-3">
    <Button variant="ghost" disabled={busy} aria-expanded={open} className="min-h-11" onClick={() => {
      setOpen(!open)
      if (!open) void load(query)
    }}>{title}</Button>
    {open && <div className="space-y-3">
      <form className="flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault()
        const search = input.trim()
        setQuery(search)
        setRows([])
        setMore(false)
        void load(search)
      }}>
        <input aria-label="Buscar arquivadas" maxLength={100} value={input} onChange={event => setInput(event.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
        <Button type="submit" variant="outline" disabled={busy} className="min-h-11">Buscar</Button>
      </form>
      {busy && <Feedback>Carregando histórico…</Feedback>}
      {error && <Feedback tone="error">Não foi possível carregar o histórico. <Button variant="link" onClick={() => void load(query)}>Tentar novamente</Button></Feedback>}
      {!busy && !error && rows.length === 0 && <Feedback>Nenhuma atividade arquivada encontrada.</Feedback>}
      <ul className="space-y-2">{rows.map(row => <li key={row.id} className="rounded-lg bg-card p-3">
        <p className="break-words text-sm font-semibold">{row.title}</p>
        {row.description && <p className="break-words text-sm text-muted-foreground">{row.description}</p>}
        <time dateTime={row.archivedAt} className="text-xs text-muted-foreground">
          {new Date(row.archivedAt).toLocaleDateString("pt-BR", { timeZone: timezone })}
        </time>
      </li>)}</ul>
      {more && !error && <Button variant="outline" disabled={busy} className="min-h-11" onClick={() => void load(query, rows.at(-1)?.id)}>Carregar mais</Button>}
    </div>}
  </section>
}

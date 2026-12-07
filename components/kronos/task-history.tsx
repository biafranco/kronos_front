"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { tasksApi } from "@/lib/api/tasks"
import type { Task } from "@/lib/types/task"
import { Button } from "@/components/ui/button"
import { Feedback } from "@/components/ui/feedback"

export function TaskHistory({ timezone, onReopen }: {
  timezone: string; onReopen: (id: string) => Promise<unknown>
}) {
  const [section, setSection] = useState<"completed" | "archived">("completed")
  const [input, setInput] = useState("")
  const [q, setQuery] = useState("")
  const [rows, setRows] = useState<Task[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")
  const revision = useRef({ value: 0 })
  const load = useCallback(async (after?: string) => {
    const current = ++revision.current.value
    setBusy(true)
    setError("")
    try {
      const page = await tasksApi.history(section, q, after)
      if (current !== revision.current.value) return
      setRows(previous => after ? [...previous, ...page.filter(row => !previous.some(existing => existing.id === row.id))] : page)
      setMore(page.length === 25)
    } catch {
      if (current === revision.current.value) setError("Não foi possível carregar o histórico. Tente novamente.")
    } finally {
      if (current === revision.current.value) setBusy(false)
    }
  }, [q, revision, section])
  useEffect(() => {
    const counter = revision.current
    const timer = setTimeout(() => void load(), 0)
    return () => { clearTimeout(timer); counter.value++ }
  }, [load, revision])

  function switchSection(next: typeof section) {
    if (next === section) return
    setRows([])
    setSection(next)
  }

  async function reopen(id: string) {
    setBusy(true)
    setError("")
    try {
      await onReopen(id)
      await load()
    } catch {
      setError("Não foi possível reabrir a tarefa. Tente novamente.")
      setBusy(false)
    }
  }

  return <section className="space-y-4 px-4 py-3" aria-label="Histórico de tarefas" aria-busy={busy}>
    <div className="flex flex-wrap gap-2">
      <Button variant={section === "completed" ? "secondary" : "ghost"} aria-pressed={section === "completed"} className="min-h-11" onClick={() => switchSection("completed")}>Concluídas</Button>
      <Button variant={section === "archived" ? "secondary" : "ghost"} aria-pressed={section === "archived"} className="min-h-11" onClick={() => switchSection("archived")}>Arquivadas</Button>
    </div>
    <form className="flex gap-2" onSubmit={event => { event.preventDefault(); if (input.trim() === q) void load(); else setQuery(input.trim()) }}>
      <input aria-label="Buscar no histórico" maxLength={100} value={input} onChange={event => setInput(event.target.value)}
        placeholder="Título ou descrição" className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm" />
      <Button type="submit" variant="outline" className="min-h-11">Buscar</Button>
    </form>
    {busy && <Feedback>Carregando histórico…</Feedback>}
    {error && <Feedback tone="error">{error} <Button variant="link" onClick={() => void load()}>Tentar novamente</Button></Feedback>}
    {!busy && !error && !rows.length && <Feedback>Nenhuma tarefa encontrada nesta seção.</Feedback>}
    {rows.map(task => <article key={task.id} className="rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{task.title}</h3>
          {(task.completedAt || task.archivedAt) && <p className="text-xs text-muted-foreground">
            {section === "archived" ? "Arquivada em" : "Concluída em"}{" "}
            {new Date((section === "archived" ? task.archivedAt : task.completedAt)!).toLocaleDateString("pt-BR", { timeZone: timezone })}
          </p>}
        </div>
        {section === "completed" && <Button disabled={busy} variant="outline" className="min-h-11" onClick={() => void reopen(task.id)}>Reabrir</Button>}
      </div>
      {(task.description || task.subtasks.length > 0) && <details className="mt-1 text-sm">
        <summary className="cursor-pointer py-2">Detalhes e subtarefas</summary>
        {task.description && <p className="break-words">{task.description}</p>}
        <ul className="mt-1 list-disc pl-5">{task.subtasks.map(subtask =>
          <li key={subtask.id}>{subtask.title} · {subtask.completedAt ? "Concluída" : "Pendente"}</li>)}</ul>
      </details>}
    </article>)}
    {more && <Button variant="outline" disabled={busy} className="min-h-11" onClick={() => void load(rows.at(-1)?.id)}>Carregar mais</Button>}
  </section>
}

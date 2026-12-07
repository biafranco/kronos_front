"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

export const input = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground"

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4">
    <h2 className="break-words text-sm font-semibold">{title}</h2>
    {children}
  </section>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 space-y-1 text-xs font-medium"><span>{label}</span>{children}</label>
}

export function useSocial<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [end, setEnd] = useState<string[]>([])
  const request = useRef(0)
  const lock = useRef(false)

  const refresh = useCallback(async () => {
    const version = ++request.current
    try {
      const result = await load()
      if (version === request.current) {
        setData(result)
        setEnd([])
        setError("")
      }
    } catch (failure) {
      if (version === request.current) setError(failure instanceof Error ? failure.message : "Não foi possível carregar os dados.")
    } finally {
      if (version === request.current) setLoading(false)
    }
  }, [load])

  useEffect(() => {
    const timer = setTimeout(refresh, 0)
    window.addEventListener("focus", refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("focus", refresh)
      request.current += 1
    }
  }, [refresh])

  async function mutate(action: () => Promise<unknown>, success: string, after?: () => Promise<unknown> | void) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await action()
      await refresh()
      await after?.()
      setNotice(success)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível concluir a operação.")
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function next<R extends { id: string }>(
    key: string, after: string,
    loadPage: (after: string) => Promise<R[]>,
    merge: (current: T, page: R[]) => T,
  ) {
    if (lock.current) return
    lock.current = true
    const version = request.current
    setBusy(true)
    try {
      const page = await loadPage(after)
      if (version !== request.current) return
      setData(current => current === undefined ? current : merge(current, page))
      if (page.length < 50) setEnd(current => [...current, key])
    } catch (failure) {
      if (version === request.current) setError(failure instanceof Error ? failure.message : "Não foi possível carregar mais dados.")
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return { data, loading, busy, error, notice, refresh, mutate, setError, next, end }
}

export function appendPage<R extends { id: string }>(current: R[], page: R[]) {
  const existing = new Set(current.map(item => item.id))
  return [...current, ...page.filter(item => !existing.has(item.id))]

}

export function Feedback({ loading, error, notice, refresh }: {
  loading: boolean; error: string; notice: string; refresh: () => Promise<void>
}) {
  return <div aria-live="polite">
    {loading && <Empty>Carregando…</Empty>}
    {notice && <p role="status" className="text-xs text-primary">{notice}</p>}
    {error && <div className="space-y-2">
      <p role="alert" className="text-xs text-destructive">{error}</p>
      <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>Atualizar dados</Button>
    </div>}
  </div>
}

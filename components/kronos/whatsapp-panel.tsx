"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { MessageCircle } from "lucide-react"
import { whatsappApi, type WhatsAppConnection, type WhatsAppHistoryItem, type WhatsAppLinkCode } from "@/lib/api/whatsapp"

export function WhatsAppPanel() {
  const [connection, setConnection] = useState<WhatsAppConnection>()
  const [history, setHistory] = useState<WhatsAppHistoryItem[]>([])
  const [linkCode, setLinkCode] = useState<WhatsAppLinkCode>()
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const action = useRef(false)
  const request = useRef(0)

  const refresh = useCallback(async () => {
    const version = ++request.current
    try {
      const [current, messages] = await Promise.all([whatsappApi.connection(), whatsappApi.history()])
      if (version !== request.current) return
      setConnection(current)
      setHistory(messages)
      if (current.linked || !current.pendingUntil) setLinkCode(undefined)
      setError(undefined)
    } catch (error) {
      if (version === request.current) setError(error instanceof Error ? error.message : "Não foi possível consultar o WhatsApp.")
    } finally {
      if (version === request.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(refresh, 0)
    window.addEventListener("focus", refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("focus", refresh)
      request.current += 1
    }
  }, [refresh])

  const pending = Boolean(connection?.pendingUntil)
  useEffect(() => {
    if (!pending) return
    const timer = setInterval(refresh, 5000)
    return () => clearInterval(timer)
  }, [pending, refresh])

  async function update(operation: () => Promise<void>) {
    if (action.current) return
    action.current = true
    setBusy(true)
    setError(undefined)
    try {
      await operation()
      await refresh()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível atualizar o vínculo.")
    } finally {
      action.current = false
      setBusy(false)
    }
  }

  return <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pb-4">
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <MessageCircle className="size-4 text-primary" /> EntreTempo no WhatsApp
      </h2>
      {loading && <p role="status" className="mt-2 text-xs text-muted-foreground">Consultando conexão…</p>}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
      {connection && <>
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {connection.linked ? `Vinculado a +${connection.phone}` :
            !connection.available ? "Número de teste indisponível." :
            pending ? "Aguardando a mensagem de vinculação." : "Telefone não vinculado."}
        </p>
        {!connection.linked && connection.available && <form className="mt-3 flex flex-col gap-2" onSubmit={event => {
          event.preventDefault()
          void update(async () => setLinkCode(await whatsappApi.generate(phone)))
        }}>
          <label className="text-xs" htmlFor="wa-phone">Seu telefone cadastrado para teste</label>
          <div className="flex flex-wrap gap-2">
            <input id="wa-phone" type="tel" placeholder="+55 DDD número" value={phone} onChange={event => setPhone(event.target.value)}
              maxLength={32} required disabled={busy}
              className="min-w-36 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm" />
            <button type="submit" disabled={busy || !phone.trim()} className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">
              Gerar código
            </button>
          </div>
        </form>}
        {linkCode && pending && !connection.linked && <div className="mt-3 space-y-2 rounded-xl border border-border bg-muted/40 p-3 text-xs">
          <p>Do telefone informado, envie esta mensagem ao número de teste. O código é de uso único.</p>
          <p className="select-all font-mono text-sm">vincular {linkCode.code}</p>
          <p className="text-muted-foreground">Válido até {new Date(linkCode.expiresAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.</p>
          <a className="font-semibold text-primary" href={`https://wa.me/${linkCode.testNumber}`} target="_blank" rel="noreferrer">
            Abrir número de teste no WhatsApp
          </a>
        </div>}
        {(connection.linked || pending) && <button type="button" disabled={busy} className="mt-3 text-xs font-medium text-destructive disabled:opacity-50"
          onClick={() => {
            if (!window.confirm(connection.linked ? "Desvincular este telefone?" : "Cancelar a vinculação?")) return
            void update(async () => { await whatsappApi.unlink(); setLinkCode(undefined) })
          }}>
          {connection.linked ? "Desvincular telefone" : "Cancelar vinculação"}
        </button>}
      </>}
    </section>
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Histórico do WhatsApp</h2>
        <button type="button" onClick={() => void refresh()} disabled={loading || busy} className="text-xs text-primary disabled:opacity-50">Atualizar</button>
      </div>
      {!loading && history.length === 0 && <p className="mt-2 text-xs text-muted-foreground">Nenhuma mensagem no histórico.</p>}
      <ol className="mt-2 flex flex-col gap-2">
        {history.map(message => <li key={message.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${message.inbound ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`}>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          <time dateTime={message.createdAt} className="mt-1 block text-[10px] opacity-75">
            {new Date(message.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
          </time>
        </li>)}
      </ol>
    </section>
  </div>
}

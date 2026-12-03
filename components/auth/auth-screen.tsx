"use client"

import { useState } from "react"
import { ArrowRight, Clock3, LoaderCircle } from "lucide-react"
import { getKeycloak } from "@/lib/auth/keycloak"

type AuthAction = "login" | "register" | "recovery"

export function AuthScreen() {
  const [pending, setPending] = useState<AuthAction | null>(null)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  async function continueToKeycloak(action: AuthAction) {
    setPending(action)
    setError("")
    setMessage("")
    try {
      const keycloak = getKeycloak()
      if (action === "register") {
        await keycloak.register({ redirectUri: window.location.origin })
      } else {
        if (action === "recovery") {
          setMessage("Na página segura, escolha “Esqueceu a senha?” para iniciar a recuperação.")
        }
        await keycloak.login({ redirectUri: window.location.origin })
      }
    } catch {
      setError("Não foi possível abrir a autenticação. Verifique sua conexão e tente novamente.")
      setPending(null)
    }
  }

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_15%,oklch(0.65_0.22_255_/_12%),transparent_42%),radial-gradient(ellipse_at_85%_90%,oklch(0.65_0.20_300_/_8%),transparent_35%)]" />
    <section aria-labelledby="auth-title" className="relative w-full max-w-md rounded-3xl border border-border bg-card/95 p-6 shadow-2xl backdrop-blur sm:p-9">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <Clock3 aria-hidden="true" className="size-6" />
        </span>
        <div>
          <p className="text-xl font-bold tracking-tight">EntreTempo</p>
          <p className="text-xs text-muted-foreground">Organize o que importa, no seu ritmo.</p>
        </div>
      </div>

      <div className="space-y-2">
        <h1 id="auth-title" className="text-2xl font-semibold tracking-tight">Sua rotina, com mais espaço.</h1>
        <p className="text-sm leading-6 text-muted-foreground">Entre ou crie sua conta para organizar tarefas, hábitos, metas e compromissos.</p>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="mt-5 rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">{message}</p>}

      <div className="mt-7 grid gap-3">
        <button type="button" onClick={() => void continueToKeycloak("login")} disabled={pending !== null}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60">
          {pending === "login" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
          Entrar <ArrowRight aria-hidden="true" className="size-4" />
        </button>
        <button type="button" onClick={() => void continueToKeycloak("register")} disabled={pending !== null}
          className="min-h-12 rounded-xl border border-border bg-background px-4 font-medium transition hover:bg-muted disabled:cursor-wait disabled:opacity-60">
          {pending === "register" ? "Abrindo cadastro…" : "Criar conta"}
        </button>
      </div>

      <button type="button" onClick={() => void continueToKeycloak("recovery")} disabled={pending !== null}
        className="mt-5 min-h-10 w-full text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60">
        Esqueci minha senha
      </button>
      <p className="mt-7 border-t border-border pt-5 text-center text-xs leading-5 text-muted-foreground">
        A autenticação é protegida pelo Keycloak. Suas credenciais não são armazenadas pelo EntreTempo.
      </p>
    </section>
  </main>
}

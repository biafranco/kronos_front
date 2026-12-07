
"use client"

import { Button } from "@/components/ui/button"
import { Feedback } from "@/components/ui/feedback"
import { useState } from "react"
import { ChevronLeft, Clock } from "lucide-react"
import { useAuth } from "@/components/providers/auth-provider"
import { usersApi } from "@/lib/api/users"

export function SettingsScreen({
  onBack,
}: {
  onBack: () => void
}) {
  const { user, refreshUser } = useAuth()

  const preferences = user?.preferences
  const currentLimit = preferences?.dailyWorkloadLimitMinutes

  const [enabled, setEnabled] = useState(
    currentLimit != null
  )

  const [hours, setHours] = useState(
    Math.floor((currentLimit ?? 480) / 60)
  )

  const [minutes, setMinutes] = useState(
    (currentLimit ?? 480) % 60
  )

  const [discoverable, setDiscoverable] = useState(preferences?.discoverableByEmail ?? true)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  async function save() {
    setError("")
    setSaved(false)

    const total = hours * 60 + minutes

    if (
      enabled &&
      (!Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 ||
        minutes < 0 ||
        minutes > 59 ||
        total < 1 ||
        total > 1440)
    ) {
      setError("Informe um limite válido de até 24 horas.")
      return
    }

    setSaving(true)

    try {
      await usersApi.updatePreferences({
        discoverableByEmail: discoverable,
        dailyWorkloadLimitMinutes: enabled
          ? total
          : null,
      })

      await refreshUser()
      setSaved(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao salvar configurações."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto p-5 gap-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" className="size-11" aria-label="Voltar ao perfil" onClick={onBack}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Button>

        <div>
          <h1 className="text-xl font-bold">
            Configurações
          </h1>
          <p className="text-xs text-muted-foreground">
            Personalize sua experiência
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-primary" />
          <h2 className="font-semibold text-sm">
            Planejamento diário
          </h2>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <label htmlFor="daily-workload-enabled" className="text-sm font-medium">
              Limite diário de atividades
            </label>
            <p className="text-xs text-muted-foreground">
              Receba alertas quando seu planejamento
              ultrapassar o limite escolhido.
            </p>
          </div>

          <input
            type="checkbox"
            id="daily-workload-enabled"
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked)
              setSaved(false)
            }}
            className="size-5 accent-primary"
          />
        </div>

        {enabled && (
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs">Horas</span>
              <input
                type="number"
                min={0}
                max={24}
                value={hours}
                onChange={(e) => {
                  setHours(Number(e.target.value))
                  setSaved(false)
                }}
                className="w-full rounded-xl border border-border bg-background p-3"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs">Minutos</span>
              <input
                type="number"
                min={0}
                max={59}
                value={minutes}
                onChange={(e) => {
                  setMinutes(Number(e.target.value))
                  setSaved(false)
                }}
                className="w-full rounded-xl border border-border bg-background p-3"
              />
            </label>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Esse limite é independente do tempo que
          você pretende dedicar ao uso do aplicativo.
          Desativá-lo não desativa os alertas de
          sobreposição de horários.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 space-y-2">
        <h2 className="font-semibold text-sm">Privacidade</h2>
        <p className="text-xs text-muted-foreground">
          Quando o assistente usa IA externa, o Kronos envia a mensagem, um trecho da conversa e dados de agenda, como títulos e horários, para gerar a resposta. Evite incluir dados sensíveis nas mensagens.
        </p>
        <label className="flex items-center justify-between gap-3 text-sm">
          Permitir que me encontrem pelo e-mail exato
          <input
            type="checkbox"
            checked={discoverable}
            onChange={(event) => {
              setDiscoverable(event.target.checked)
              setSaved(false)
            }}
            className="size-5 accent-primary"
          />
        </label>
      </section>

      {error && <Feedback tone="error">{error}</Feedback>}
      {saved && <Feedback>Configurações salvas.</Feedback>}

      <Button disabled={saving} onClick={() => void save()} className="min-h-11 rounded-xl font-semibold">
        {saving ? "Salvando..." : "Salvar configurações"}
      </Button>
    </div>
  )
}


"use client"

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
        <button onClick={onBack}>
          <ChevronLeft className="size-5" />
        </button>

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
            <p className="text-sm font-medium">
              Limite diário de atividades
            </p>
            <p className="text-xs text-muted-foreground">
              Receba alertas quando seu planejamento
              ultrapassar o limite escolhido.
            </p>
          </div>

          <input
            type="checkbox"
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

      {error && (
        <p className="text-sm text-red-500">
          {error}
        </p>
      )}

      {saved && (
        <p className="text-sm text-green-500">
          Configurações salvas.
        </p>
      )}

      <button
        disabled={saving}
        onClick={() => void save()}
        className="rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {saving ? "Salvando..." : "Salvar configurações"}
      </button>
    </div>
  )
}

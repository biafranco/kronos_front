
"use client"

import { useState } from "react"
import { DateTime } from "luxon"
import { X } from "lucide-react"

import { tasksApi } from "@/lib/api/tasks"
import { goalsApi } from "@/lib/api/goals"
import { habitsApi } from "@/lib/api/habits"

import type { Category, Task, Priority } from "@/lib/types/task"
import type { Goal } from "@/lib/types/goal"
import type { Habit } from "@/lib/types/habit"

type ActivityType = "task" | "habit" | "goal"

interface Props {
  type: ActivityType
  activity?: Task | Goal | Habit
  selectedDate: string
  timezone: string
  categories: Category[]
  onClose: () => void
  onSaved: (id: string) => void | Promise<void>
}

const labels = {
  task: "Tarefa",
  habit: "Hábito",
  goal: "Meta",
}

const weekdays = [
  "Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb",
]

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"

export function CalendarActivityForm({
  type,
  activity,
  selectedDate,
  timezone,
  categories,
  onClose,
  onSaved,
}: Props) {
  const task = type === "task"
    ? activity as Task | undefined
    : undefined

  const goal = type === "goal"
    ? activity as Goal | undefined
    : undefined

  const habit = type === "habit"
    ? activity as Habit | undefined
    : undefined

  const [title, setTitle] = useState(
    task?.title ?? goal?.title ?? habit?.name ?? ""
  )

  const [description, setDescription] = useState(
    activity?.description ?? ""
  )

  const [categoryId, setCategoryId] = useState(
    activity?.categoryId ?? ""
  )

  const originalDeadline = task?.dueAt ?? goal?.dueAt

  const [dueAt, setDueAt] = useState(
    originalDeadline
      ? DateTime.fromISO(originalDeadline)
          .setZone(timezone)
          .toFormat("yyyy-MM-dd'T'HH:mm")
      : `${selectedDate}T18:00`
  )

  const [hasDeadline, setHasDeadline] = useState(
    activity ? Boolean(originalDeadline) : true
  )

  const [priority, setPriority] = useState<Priority>(
    task?.priority ?? "MEDIUM"
  )

  const [estimatedMinutes, setEstimatedMinutes] = useState(
    task?.estimatedMinutes?.toString() ?? ""
  )

  const [days, setDays] = useState<number[]>(
    habit?.weekdays ?? [0, 1, 2, 3, 4, 5, 6]
  )

  const [startDate, setStartDate] = useState(
    habit?.startDate.slice(0, 10) ?? selectedDate
  )

  const [endDate, setEndDate] = useState(
    habit?.endDate?.slice(0, 10) ?? ""
  )

  const [targetAmount, setTargetAmount] = useState(
    habit?.targetAmount ?? 1
  )

  const [unit, setUnit] = useState(
    habit?.unit ?? ""
  )

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  function toggleDay(day: number) {
    setDays((previous) =>
      previous.includes(day)
        ? previous.filter((d) => d !== day)
        : [...previous, day].sort((a, b) => a - b)
    )
  }

  async function save() {
    if (busy) return

    setError("")

    if (!title.trim()) {
      setError("Informe um título.")
      return
    }

    const deadline = DateTime.fromISO(dueAt, {
      zone: timezone,
    })

    if (
      type !== "habit" &&
      hasDeadline &&
      !deadline.isValid
    ) {
      setError("Informe um prazo válido.")
      return
    }

    if (
      type === "task" &&
      estimatedMinutes &&
      (!Number.isInteger(Number(estimatedMinutes)) ||
        Number(estimatedMinutes) < 1)
    ) {
      setError("Informe uma duração válida.")
      return
    }

    if (type === "habit") {
      if (!days.length) {
        setError("Selecione pelo menos um dia da semana.")
        return
      }

      if (!startDate || (endDate && endDate < startDate)) {
        setError("Informe um período válido.")
        return
      }

      if (!Number.isFinite(targetAmount) || targetAmount < 0.01) {
        setError("Informe uma quantidade válida.")
        return
      }
    }

    setBusy(true)

    try {
      const common = {
        description: description.trim(),
        categoryId: categoryId || null,
      }

      const deadlineValue = hasDeadline
        ? deadline.toUTC().toISO()!
        : null

      let id: string

      if (type === "task") {
        const data = {
          ...common,
          title: title.trim(),
          priority,
          dueAt: deadlineValue,
          estimatedMinutes: estimatedMinutes
            ? Number(estimatedMinutes)
            : null,
        }

        const result = activity
          ? await tasksApi.update(activity.id, data)
          : await tasksApi.create(data)

        id = result.id
      } else if (type === "goal") {
        const data = {
          ...common,
          title: title.trim(),
          dueAt: deadlineValue,
        }

        const result = activity
          ? await goalsApi.update(activity.id, data)
          : await goalsApi.create(data)

        id = result.id
      } else {
        const data = {
          ...common,
          name: title.trim(),
          weekdays: days,
          startDate,
          endDate: endDate || null,
          targetAmount,
          unit: unit.trim() || null,
        }

        const result = activity
          ? await habitsApi.update(activity.id, data)
          : await habitsApi.create(data)

        id = result.id
      }

      await onSaved(id)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a atividade."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50">
      <div className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-background border border-border p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">
            {activity ? "Editar" : "Criar"} {labels[type]}
          </h2>

          <button disabled={busy} onClick={onClose}>
            <X className="size-5" />
          </button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium">
              {type === "habit" ? "Nome" : "Título"}
            </span>
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">
              Descrição
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={fieldClass}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">
              Categoria
            </span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={fieldClass}
            >
              <option value="">Sem categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          {type !== "habit" && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={hasDeadline}
                  onChange={(e) => setHasDeadline(e.target.checked)}
                  className="accent-primary"
                />
                Definir prazo
              </label>

              {hasDeadline && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium">
                    Prazo
                  </span>
                  <input
                    required
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className={fieldClass}
                  />
                </label>
              )}
            </>
          )}

          {type === "task" && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  Prioridade
                </span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className={fieldClass}
                >
                  <option value="LOW">Baixa</option>
                  <option value="MEDIUM">Média</option>
                  <option value="HIGH">Alta</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  Duração estimada (minutos)
                </span>
                <input
                  type="number"
                  min={1}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                  className={fieldClass}
                />
              </label>
            </>
          )}

          {type === "habit" && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium">
                  Dias da semana
                </p>

                <div className="grid grid-cols-7 gap-1">
                  {weekdays.map((day, index) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(index)}
                      className={`rounded-lg border py-2 text-xs ${
                        days.includes(index)
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border"
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  Data inicial
                </span>
                <input
                  required
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  Data final (opcional)
                </span>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={fieldClass}
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium">
                    Quantidade
                  </span>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step="any"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(Number(e.target.value))}
                    className={fieldClass}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">
                    Unidade
                  </span>
                  <input
                    value={unit}
                    placeholder="Ex.: copos"
                    onChange={(e) => setUnit(e.target.value)}
                    className={fieldClass}
                  />
                </label>
              </div>
            </>
          )}

          {type === "goal" && (
            <p className="text-xs text-muted-foreground">
              Você pode criar uma meta sem vincular tarefas.
              As etapas poderão ser adicionadas posteriormente.
            </p>
          )}

          {error && (
            <p className="text-xs text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Salvando..." : "Salvar atividade"}
          </button>
        </form>
      </div>
    </div>
  )
}

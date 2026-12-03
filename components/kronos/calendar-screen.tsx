"use client"
import { CalendarActivityForm } from "./calendar-activity-form"

import type { Task } from "@/lib/types/task"
import type { Habit } from "@/lib/types/habit"
import type { Goal } from "@/lib/types/goal"
import { useState } from "react"
import { DateTime } from "luxon"

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertTriangle,
  Pencil,
  Trash2,
  Check,
  Clock,
  X,
  Loader2,
  CalendarDays,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useCalendar } from "@/hooks/use-calendar"
import { useAuth } from "@/components/providers/auth-provider"
import { eventsApi } from "@/lib/api/events"

import type {
  CalendarItem,
  CalendarItemType,
  CreateEventData,
  CreateCalendarEntryData,
} from "@/lib/types/calendar"

const DAYS = [
  "Dom", "Seg", "Ter", "Qua",
  "Qui", "Sex", "Sáb",
]

const typeConfig = {
  event: {
    color: "bg-[oklch(0.62_0.18_230)]",
    label: "Evento",
    text: "text-[oklch(0.62_0.18_230)]",
    border: "border-[oklch(0.62_0.18_230/30%)]",
    bg: "bg-[oklch(0.62_0.18_230/12%)]",
  },
  task: {
    color: "bg-[oklch(0.65_0.16_155)]",
    label: "Tarefa",
    text: "text-[oklch(0.65_0.16_155)]",
    border: "border-[oklch(0.65_0.16_155/30%)]",
    bg: "bg-[oklch(0.65_0.16_155/12%)]",
  },
  habit: {
    color: "bg-[oklch(0.70_0.18_55)]",
    label: "Hábito",
    text: "text-[oklch(0.70_0.18_55)]",
    border: "border-[oklch(0.70_0.18_55/30%)]",
    bg: "bg-[oklch(0.70_0.18_55/12%)]",
  },
  goal: {
    color: "bg-[oklch(0.65_0.20_300)]",
    label: "Meta",
    text: "text-[oklch(0.65_0.20_300)]",
    border: "border-[oklch(0.65_0.20_300/30%)]",
    bg: "bg-[oklch(0.65_0.20_300/12%)]",
  },
}

type View = "day" | "week" | "month"

interface CalendarForm {
  type: CalendarItemType
  entityId: string
  title: string
  description: string
  location: string
  categoryId: string
  startsAt: string
  endsAt: string
  allDay: boolean
}

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"

function formatDuration(minutes: number) {
  if (!minutes) return "0min"

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return [
    hours ? `${hours}h` : "",
    rest ? `${rest}min` : "",
  ].filter(Boolean).join(" ")
}

function sourceLabel(item: CalendarItem) {
  switch (item.source) {
    case "DEADLINE":
      return "Prazo"
    case "ENTRY":
      return "Horário reservado"
    case "RECURRENCE":
      return "Recorrente"
    default:
      return "Compromisso"
  }
}

export function CalendarScreen() {
  const { user } = useAuth()

  const timezone =
    user?.timezone ?? "America/Sao_Paulo"

  const today = DateTime.now()
    .setZone(timezone)
    .toISODate()!

  const [selectedDate, setSelectedDate] =
    useState(today)

  const [view, setView] =
    useState<View>("day")

  const [modalOpen, setModalOpen] =
    useState(false)

  const [editing, setEditing] =
    useState<CalendarItem | null>(null)

  const [formError, setFormError] =
    useState("")

  const [opening, setOpening] =
    useState(false)

  const [form, setForm] =
    useState<CalendarForm>({
      type: "event",
      entityId: "",
      title: "",
      description: "",
      location: "",
      categoryId: "",
      startsAt: "",
      endsAt: "",
      allDay: false,
    })

  const [activityEditor, setActivityEditor] = useState<{
    type: "task" | "habit" | "goal"
    activity?: Task | Habit | Goal
    selectAfterCreate?: boolean
  } | null>(null)

  const selected = DateTime.fromISO(
    selectedDate,
    { zone: timezone },
  )

  const monthStart = selected.startOf("month")
  const monthEnd = selected.endOf("month")

  const weekStart = selected
    .startOf("day")
    .minus({ days: selected.weekday % 7 })

  const weekEnd = weekStart.plus({ days: 6 })

  const rangeStart =
    weekStart.toMillis() < monthStart.toMillis()
      ? weekStart
      : monthStart

  const rangeEnd =
    weekEnd.toMillis() > monthEnd.toMillis()
      ? weekEnd
      : monthEnd

  const {
    calendar,
    tasks,
    habits,
    goals,
    categories,
    loading,
    busy,
    error,
    reload,
    createEvent,
    updateEvent,
    deleteEvent,
    createEntry,
    updateEntry,
    deleteEntry,
    toggleTask,
    logHabit,
    toggleGoal,
  } = useCalendar(
    rangeStart.toISODate()!,
    rangeEnd.toISODate()!,
  )

  const dayMap = new Map(
    calendar?.days.map(
      (day) => [day.date, day],
    ) ?? [],
  )

  const currentDay = dayMap.get(selectedDate)
  const items = currentDay?.items ?? []

  const weekDays = Array.from(
    { length: 7 },
    (_, i) => weekStart.plus({ days: i }),
  )

  const monthDays = Array.from(
    { length: monthStart.daysInMonth ?? 30 },
    (_, i) => monthStart.plus({ days: i }),
  )

  const availableActivities =
    form.type === "task"
      ? tasks
          .filter((task) => task.status !== "CANCELLED")
          .map((task) => ({
            id: task.id,
            title: task.title,
          }))
      : form.type === "habit"
        ? habits.map((habit) => ({
            id: habit.id,
            title: habit.name,
          }))
        : goals.map((goal) => ({
            id: goal.id,
            title: goal.title,
          }))

  function changeDate(direction: number) {
    setSelectedDate((previous) => {
      const date = DateTime.fromISO(previous, {
        zone: timezone,
      })

      const next = date.plus(
        view === "month"
          ? { months: direction }
          : view === "week"
            ? { weeks: direction }
            : { days: direction }
      )

      return next.toISODate()!
    })
  }

  function changeMonth(direction: number) {
    setSelectedDate((previous) =>
      DateTime.fromISO(previous, {
        zone: timezone,
      })
        .plus({ months: direction })
        .toISODate()!
    )
  }

  function updateForm<K extends keyof CalendarForm>(
    key: K,
    value: CalendarForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  function openCreate() {
    setEditing(null)
    setFormError("")

    setForm({
      type: "event",
      entityId: "",
      title: "",
      description: "",
      location: "",
      categoryId: "",
      startsAt: `${selectedDate}T09:00`,
      endsAt: `${selectedDate}T10:00`,
      allDay: false,
    })

    setModalOpen(true)
  }

  async function openEdit(item: CalendarItem) {
    if (opening || busy) return

    if (
      item.source !== "EVENT" &&
      item.source !== "ENTRY"
    ) {
      return
    }

    setOpening(true)
    setFormError("")

    try {
      const event =
        item.source === "EVENT"
          ? await eventsApi.get(item.entityId)
          : null

      setEditing(item)

      setForm({
        type: item.type,
        entityId: item.entityId,
        title: item.title,
        description: item.description ?? "",
        location: event?.location ?? "",
        categoryId: item.categoryId ?? "",
        startsAt: DateTime.fromISO(
          item.startsAt,
          { zone: timezone },
        ).toFormat("yyyy-MM-dd'T'HH:mm"),
        endsAt: DateTime.fromISO(
          item.endsAt!,
          { zone: timezone },
        ).toFormat("yyyy-MM-dd'T'HH:mm"),
        allDay: item.allDay,
      })

      setModalOpen(true)
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar compromisso",
      )
    } finally {
      setOpening(false)
    }
  }

  function scheduleItem(item: CalendarItem) {
    setEditing(null)
    setFormError("")

    const start = selected.set({
      hour: 9,
      minute: 0,
      second: 0,
      millisecond: 0,
    })

    const end = start.plus({
      minutes: item.durationMinutes || 60,
    })

    setForm({
      type: item.type,
      entityId: item.entityId,
      title: item.title,
      description: item.description ?? "",
      location: "",
      categoryId: item.categoryId ?? "",
      startsAt: start.toFormat(
        "yyyy-MM-dd'T'HH:mm",
      ),
      endsAt: end.toFormat(
        "yyyy-MM-dd'T'HH:mm",
      ),
      allDay: false,
    })

    setModalOpen(true)
  }

  async function save() {
    setFormError("")

    if (
      form.type === "event" &&
      !form.title.trim()
    ) {
      setFormError("Informe o título.")
      return
    }

    if (
      form.type !== "event" &&
      !form.entityId
    ) {
      setFormError("Selecione uma atividade.")
      return
    }

    let start = DateTime.fromISO(
      form.startsAt,
      { zone: timezone },
    )

    let end = DateTime.fromISO(
      form.endsAt,
      { zone: timezone },
    )

    if (form.allDay && form.type === "event") {
      start = start.startOf("day")
      end = end.startOf("day")

      if (end.toMillis() <= start.toMillis()) {
        end = start.plus({ days: 1 })
      }
    }

    if (
      !start.isValid ||
      !end.isValid ||
      end.toMillis() <= start.toMillis()
    ) {
      setFormError(
        "O término deve ser posterior ao início.",
      )
      return
    }

    const period = {
      startsAt: start.toUTC().toISO()!,
      endsAt: end.toUTC().toISO()!,
    }

    let success = false

    if (form.type === "event") {
      const data: CreateEventData = {
        ...period,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        categoryId: form.categoryId || null,
        allDay: form.allDay,
      }

      success = editing
        ? await updateEvent(editing.entityId, data)
        : await createEvent(data)
    } else {
      const data: CreateCalendarEntryData = {
        ...period,
        ...(form.type === "task"
          ? { taskId: form.entityId }
          : form.type === "habit"
            ? { habitId: form.entityId }
            : { goalId: form.entityId }),
      }

      success = editing
        ? await updateEntry(
            editing.id.replace("entry:", ""),
            period,
          )
        : await createEntry(data)
    }

    if (success) {
      setModalOpen(false)
      setSelectedDate(start.toISODate()!)
    }
  }

  async function removeItem(item: CalendarItem) {
    if (!window.confirm(
      "Deseja remover este agendamento?",
    )) return

    if (item.source === "EVENT") {
      await deleteEvent(item.entityId)
    } else if (item.source === "ENTRY") {
      await deleteEntry(
        item.id.replace("entry:", ""),
      )
    }
  }

  async function completeItem(item: CalendarItem) {
    setFormError("")

    if (item.type === "task") {
      await toggleTask(
        item.entityId,
        !item.completed,
      )
      return
    }

    if (item.type === "goal") {
      await toggleGoal(
        item.entityId,
        !item.completed,
      )
      return
    }

    if (item.type === "habit") {
      const habit = habits.find(
        (h) => h.id === item.entityId,
      )

      if (!habit) return

      const occurrenceDate = DateTime.fromISO(
        item.startsAt,
        { zone: timezone },
      ).toISODate()!

      if (occurrenceDate > today) {
        setFormError(
          "Não é possível registrar hábitos futuros.",
        )
        return
      }

      await logHabit(
        habit.id,
        occurrenceDate,
        item.completed ? 0 : habit.targetAmount,
      )
    }
  }

  function itemTime(item: CalendarItem) {
    if (item.allDay) return "Dia todo"

    const start = DateTime.fromISO(
      item.startsAt,
      { zone: timezone },
    )

    if (start.toISODate() !== item.date) {
      return "00:00"
    }

    return start.toFormat("HH:mm")
  }
  function editActivity(item: CalendarItem) {
    if (item.type === "event") {
      void openEdit(item)
      return
    }

    const activity =
      item.type === "task"
        ? tasks.find((task) => task.id === item.entityId)
        : item.type === "habit"
          ? habits.find((habit) => habit.id === item.entityId)
          : goals.find((goal) => goal.id === item.entityId)

    if (!activity) {
      setFormError("Atividade não encontrada.")
      return
    }

    setActivityEditor({
      type: item.type,
      activity,
    })
  }
  function renderItem(item: CalendarItem) {
    const cfg = typeConfig[item.type]

    const editable =
      item.source === "EVENT" ||
      item.source === "ENTRY"

    return (
      <div
        key={item.id}
        className={cn(
          "flex items-start gap-3 p-3 rounded-2xl border",
          cfg.bg,
          cfg.border,
          item.conflict && "ring-1 ring-red-500/40",
          item.completed && "opacity-60",
        )}
      >
        <div className="flex flex-col items-center gap-1 shrink-0 min-w-10">
          <p className="text-xs font-semibold">
            {itemTime(item)}
          </p>
          <div className={cn(
            "w-0.5 h-6 rounded-full",
            cfg.color,
          )} />
        </div>

        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium break-words",
            item.completed && "line-through",
          )}>
            {item.title}
          </p>

          <div className="flex items-center flex-wrap gap-1.5 mt-1">
            <Badge className={cn(
              "text-xs rounded-full border-none",
              cfg.bg,
              cfg.text,
            )}>
              {cfg.label}
            </Badge>

            <span className="text-xs text-muted-foreground">
              {sourceLabel(item)}
            </span>

            {item.durationMinutes > 0 && (
              <span className="text-xs text-muted-foreground">
                {formatDuration(item.durationMinutes)}
              </span>
            )}

            {item.conflict && (
              <Badge className="bg-red-500/15 text-red-500 border-none">
                Sobreposição
              </Badge>
            )}
          </div>

          {item.description && (
            <p className="text-xs text-muted-foreground mt-2 break-words">
              {item.description}
            </p>
          )}

          <div className="flex items-center flex-wrap gap-3 mt-2">
            {item.type !== "event" && (
              <button
                disabled={busy || opening}
                onClick={() => editActivity(item)}
                className="flex items-center gap-1 text-xs text-primary"
              >
                <Pencil className="size-3.5" />
                Editar atividade
              </button>
            )}

            {item.source === "ENTRY" && (
              <button
                disabled={busy || opening}
                onClick={() => void openEdit(item)}
                className="flex items-center gap-1 text-xs text-primary"
              >
                <Clock className="size-3.5" />
                Reagendar
              </button>
            )}
            {/* Activity completion button */}
            {item.type !== "event" && (
              <button
                disabled={busy}
                onClick={() => void completeItem(item)}
                className="flex items-center gap-1 text-xs font-medium text-primary disabled:opacity-40"
              >
                <Check className="size-3.5" />
                {item.completed ? "Reabrir" : "Concluir"}
              </button>
            )}

            {item.source === "DEADLINE" &&
              !item.completed && (
                <button
                  disabled={busy}
                  onClick={() => scheduleItem(item)}
                  className="flex items-center gap-1 text-xs text-primary"
                >
                  <Clock className="size-3.5" />
                  Agendar
                </button>
              )}
          </div>
        </div>

        {editable && (
          <div className="flex flex-col gap-3">
            {item.source === "EVENT" && (
              <button
                disabled={busy || opening}
                onClick={() => void openEdit(item)}
                aria-label="Editar evento"
              >
                <Pencil className="size-3.5 text-muted-foreground" />
              </button>
            )}

            <button
              disabled={busy}
              onClick={() => void removeItem(item)}
              aria-label={item.source === "ENTRY" ? "Remover agendamento" : "Excluir evento"}
            >
              <Trash2 className="size-3.5 text-red-500" />
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">
            Calendário
          </h1>
          <p className="text-xs text-muted-foreground">
            Visão integrada do seu tempo
          </p>
        </div>

        <button
          onClick={openCreate}
          disabled={busy}
          className="size-9 rounded-xl bg-primary flex items-center justify-center"
          aria-label="Adicionar atividade"
        >
          <Plus className="size-4 text-primary-foreground" />
        </button>
      </div>

      {/* View tabs */}
      <div className="px-5 mb-4">
        <div className="flex bg-muted rounded-xl p-1 gap-1">
          {(["day", "week", "month"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "flex-1 py-1.5 rounded-lg text-xs font-semibold",
                view === v
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {v === "day"
                ? "Dia"
                : v === "week"
                  ? "Semana"
                  : "Mês"}
            </button>
          ))}
        </div>
      </div>

      {/* Month calendar */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => changeMonth(-1)}
              className="size-7 rounded-lg bg-muted flex items-center justify-center"
              aria-label="Mês anterior"
            >
              <ChevronLeft className="size-4" />
            </button>

            <p className="text-sm font-semibold capitalize">
              {selected.setLocale("pt-BR").toFormat("MMMM yyyy")}
            </p>

            <button
              onClick={() => changeMonth(1)}
              className="size-7 rounded-lg bg-muted flex items-center justify-center"
              aria-label="Próximo mês"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 mb-2">
            {DAYS.map((day) => (
              <div
                key={day}
                className="text-center text-xs text-muted-foreground py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {Array.from({
              length: monthStart.weekday % 7,
            }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {monthDays.map((day) => {
              const date = day.toISODate()!
              const data = dayMap.get(date)
              const active = date === selectedDate

              const types = Array.from(
                new Set(
                  data?.items.map((item) => item.type) ?? [],
                ),
              )

              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={cn(
                    "flex flex-col items-center gap-1 py-1.5 rounded-xl min-h-10",
                    active
                      ? "bg-primary text-primary-foreground"
                      : date === today
                        ? "bg-primary/20 text-primary"
                        : "hover:bg-muted",
                  )}
                >
                  <span className="text-sm font-medium">
                    {day.day}
                  </span>

                  <div className="flex gap-0.5">
                    {types.map((type) => (
                      <div
                        key={type}
                        className={cn(
                          "size-1 rounded-full",
                          active
                            ? "bg-primary-foreground"
                            : typeConfig[type].color,
                        )}
                      />
                    ))}

                    {(data?.hasConflicts ||
                      data?.overloaded) && (
                      <div className="size-1 rounded-full bg-red-500" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="px-5 mb-4 flex items-center gap-3 flex-wrap">
        {Object.entries(typeConfig).map(([key, cfg]) => (
          <div
            key={key}
            className="flex items-center gap-1.5"
          >
            <div className={cn(
              "size-2 rounded-full",
              cfg.color,
            )} />
            <span className="text-xs text-muted-foreground">
              {cfg.label}
            </span>
          </div>
        ))}
      </div>

      {/* Date navigation */}
      <div className="px-5 mb-4 flex items-center justify-between">
        <button
          onClick={() => changeDate(-1)}
          aria-label="Período anterior"
        >
          <ChevronLeft className="size-4" />
        </button>

        <div className="text-center">
          <p className="text-sm font-semibold">
            {view === "week"
              ? `${weekStart.toFormat("dd/MM")} – ${weekEnd.toFormat("dd/MM")}`
              : selected.toFormat("dd/MM/yyyy")}
          </p>

          <button
            onClick={() => setSelectedDate(today)}
            className="text-xs text-primary"
          >
            Voltar para hoje
          </button>
        </div>

        <button
          onClick={() => changeDate(1)}
          aria-label="Próximo período"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {/* Errors */}
      {(error || formError) && (
        <div className="mx-5 mb-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3">
          <p className="text-xs text-red-500">
            {formError || error}
          </p>
          {error && (
            <button
              onClick={() => void reload()}
              className="text-xs underline mt-1"
            >
              Tentar novamente
            </button>
          )}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10">
          <Loader2 className="size-4 animate-spin" />
          <span className="text-xs text-muted-foreground">
            Carregando agenda...
          </span>
        </div>
      ) : (
        <>
          {/* Daily workload */}
          {currentDay && (
            <div className="mx-5 mb-3 rounded-2xl border border-border bg-card p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold">
                  Tempo planejado
                </p>

                <p className="text-xs font-semibold">
                  {formatDuration(currentDay.scheduledMinutes)}
                  {currentDay.availabilityMinutes !== null &&
                    ` / ${formatDuration(currentDay.availabilityMinutes)}`}
                </p>
              </div>

              {currentDay.availabilityMinutes !== null && (
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      currentDay.overloaded
                        ? "bg-red-500"
                        : "bg-primary",
                    )}
                    style={{
                      width: `${Math.min(
                        100,
                        currentDay.scheduledMinutes /
                          Math.max(
                            1,
                            currentDay.availabilityMinutes,
                          ) * 100,
                      )}%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {currentDay?.hasConflicts && (
            <div className="mx-5 mb-3 flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              <AlertTriangle className="size-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-500">
                Existem atividades com horários sobrepostos.
              </p>
            </div>
          )}

          {currentDay?.overloaded && (
            <div className="mx-5 mb-3 flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 rounded-xl p-3">
              <AlertTriangle className="size-4 text-orange-500 shrink-0" />
              <p className="text-xs text-orange-500">
                Você planejou{" "}
                {formatDuration(
                  currentDay.scheduledMinutes -
                    (currentDay.availabilityMinutes ?? 0),
                )}{" "}
                acima do seu limite diário de atividades.
              </p>
            </div>
          )}

          {/* Weekly view */}
          {view === "week" && (
            <div className="px-5 mb-4 flex gap-2 overflow-x-auto scrollbar-hide">
              {weekDays.map((day) => {
                const date = day.toISODate()!
                const data = dayMap.get(date)

                return (
                  <button
                    key={date}
                    onClick={() => {
                      setSelectedDate(date)
                      setView("day")
                    }}
                    className={cn(
                      "shrink-0 w-20 bg-card border rounded-2xl p-3 flex flex-col gap-2",
                      date === selectedDate
                        ? "border-primary"
                        : "border-border",
                    )}
                  >
                    <span className="text-xs text-muted-foreground">
                      {DAYS[day.weekday % 7]}
                    </span>

                    <span className={cn(
                      "text-lg font-bold",
                      date === today && "text-primary",
                    )}>
                      {day.day}
                    </span>

                    {data?.items.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          "h-1.5 rounded-full",
                          typeConfig[item.type].color,
                        )}
                      />
                    ))}

                    {!data?.items.length && (
                      <span className="text-xs text-muted-foreground">
                        Livre
                      </span>
                    )}

                    {(data?.items.length ?? 0) > 4 && (
                      <span className="text-xs">
                        +{data!.items.length - 4}
                      </span>
                    )}

                    {(data?.hasConflicts || data?.overloaded) && (
                      <AlertTriangle className="size-3 text-red-500 mx-auto" />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Monthly summary */}
          {view === "month" && (
            <div className="mx-5 mb-4 grid grid-cols-2 gap-2">
              {Object.entries(typeConfig).map(([type, cfg]) => {
                const count = new Set(
                  monthDays.flatMap((day) =>
                    (dayMap.get(day.toISODate()!)?.items ?? [])
                      .filter((item) => item.type === type)
                      .map((item) => item.id),
                  ),
                ).size

                return (
                  <div
                    key={type}
                    className={cn(
                      "rounded-xl border p-3",
                      cfg.bg,
                      cfg.border,
                    )}
                  >
                    <p className="text-xl font-bold">
                      {count}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {cfg.label}
                    </p>
                  </div>
                )
              })}
            </div>
          )}

          {/* Daily timeline */}
          <div className="px-5 pb-6">
            <p className="text-sm font-semibold mb-3">
              Agenda do dia — {selected.toFormat("dd/MM")}
            </p>

            {items.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center">
                <CalendarDays className="size-8 mx-auto text-muted-foreground mb-3" />

                <p className="text-sm text-muted-foreground">
                  Nenhuma atividade neste dia
                </p>

                <button
                  onClick={openCreate}
                  className="text-xs text-primary mt-2"
                >
                  Adicionar atividade
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map(renderItem)}
              </div>
            )}
          </div>
        </>
      )}

      {/* Creation and editing modal */}
      {modalOpen && !activityEditor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
          <div className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-background border border-border p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">
                {editing
                  ? "Editar agendamento"
                  : "Adicionar à agenda"}
              </h2>

              <button
                disabled={busy}
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
              >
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
              {!editing && (
                <div className="grid grid-cols-4 gap-1">
                  {(Object.keys(typeConfig) as CalendarItemType[]).map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          type,
                          entityId: "",
                          allDay: false,
                        }))
                      }
                      className={cn(
                        "rounded-lg py-2 text-xs border",
                        form.type === type
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border",
                      )}
                    >
                      {typeConfig[type].label}
                    </button>
                  ))}
                </div>
              )}

              {form.type === "event" ? (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium">
                      Título
                    </span>
                    <input
                      required
                      maxLength={200}
                      value={form.title}
                      onChange={(e) =>
                        updateForm("title", e.target.value)
                      }
                      className={fieldClass}
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium">
                      Descrição
                    </span>
                    <textarea
                      value={form.description}
                      onChange={(e) =>
                        updateForm("description", e.target.value)
                      }
                      className={fieldClass}
                      rows={2}
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium">
                      Local
                    </span>
                    <input
                      value={form.location}
                      onChange={(e) =>
                        updateForm("location", e.target.value)
                      }
                      className={fieldClass}
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium">
                      Categoria
                    </span>
                    <select
                      value={form.categoryId}
                      onChange={(e) =>
                        updateForm("categoryId", e.target.value)
                      }
                      className={fieldClass}
                    >
                      <option value="">Sem categoria</option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.allDay}
                      onChange={(e) =>
                        updateForm("allDay", e.target.checked)
                      }
                    />
                    Dia inteiro
                  </label>
                </>
              ) : (
                <label className="block space-y-1">
                  <span className="text-xs font-medium">
                    Atividade
                  </span>

                  <select
                    required
                    disabled={Boolean(editing)}
                    value={form.entityId}
                    onChange={(e) =>
                      updateForm("entityId", e.target.value)
                    }
                    className={fieldClass}
                  >
                    <option value="">
                      Selecione uma atividade
                    </option>

                    {availableActivities.map((activity) => (
                      <option
                        key={activity.id}
                        value={activity.id}
                      >
                        {activity.title}
                      </option>
                    ))}
                  </select>
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => {
                        if (form.type === "event") return

                        setActivityEditor({
                          type: form.type,
                          selectAfterCreate: true,
                        })
                      }}
                      className="flex items-center gap-1 text-xs font-medium text-primary py-2"
                    >
                      <Plus className="size-4" />
                      Criar nova atividade
                    </button>
                  )}
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  Início
                </span>

                <input
                  type={form.allDay ? "date" : "datetime-local"}
                  required
                  value={
                    form.allDay
                      ? form.startsAt.slice(0, 10)
                      : form.startsAt
                  }
                  onChange={(e) =>
                    updateForm(
                      "startsAt",
                      form.allDay
                        ? `${e.target.value}T00:00`
                        : e.target.value,
                    )
                  }
                  className={fieldClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium">
                  {form.allDay
                    ? "Término (data exclusiva)"
                    : "Término"}
                </span>

                <input
                  type={form.allDay ? "date" : "datetime-local"}
                  required
                  value={
                    form.allDay
                      ? form.endsAt.slice(0, 10)
                      : form.endsAt
                  }
                  onChange={(e) =>
                    updateForm(
                      "endsAt",
                      form.allDay
                        ? `${e.target.value}T00:00`
                        : e.target.value,
                    )
                  }
                  className={fieldClass}
                />
              </label>

              {form.allDay && (
                <p className="text-xs text-muted-foreground">
                  Para um evento de um dia, selecione o
                  dia seguinte como término.
                </p>
              )}

              {form.type !== "event" && (
                <p className="text-xs text-muted-foreground">
                  Reservar um horário não altera o prazo
                  nem a recorrência original da atividade.
                </p>
              )}

              {(formError || error) && (
                <p className="text-xs text-red-500">
                  {formError || error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Salvando..." : "Salvar"}
              </button>
            </form>
          </div>
        </div>
      )}
      {activityEditor && (
        <CalendarActivityForm
          type={activityEditor.type}
          activity={activityEditor.activity}
          selectedDate={selectedDate}
          timezone={timezone}
          categories={categories}
          onClose={() => setActivityEditor(null)}
          onSaved={async (id) => {
            if (activityEditor.selectAfterCreate) {
              updateForm("entityId", id)
            }

            await reload()
            setActivityEditor(null)
          }}
        />
      )}
    </div>
  )
}

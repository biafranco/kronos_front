"use client"

import { useState } from "react"
import { AchievementsPanel } from "./achievements-panel"

import {
  Plus,
  Flame,
  Trophy,
  Target,
  Check,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  Minus,
  Clock,
  CalendarDays,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

import { useHabitsGoals } from "@/hooks/use-habits-goals"
import { useAuth } from "@/components/providers/auth-provider"

import type { Habit } from "@/lib/types/habit"
import type { Goal, GoalMilestone } from "@/lib/types/goal"

const tabs = ["Hábitos", "Metas", "Conquistas"] as const
type Tab = typeof tabs[number]

const weekLabels = [
  "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom",
]

const weekDays = [1, 2, 3, 4, 5, 6, 0]

const habitIcons = [
  "💧", "🧘", "🏃", "📖", "💊",
  "🎯", "💻", "🥗", "🌙", "☀️",
  "🧹", "✍️", "🎵", "🧠", "⭐",
]

const inputClass =
  "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"

const primaryButton =
  "bg-primary text-primary-foreground rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-40"

function todayDate(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value

  return `${get("year")}-${get("month")}-${get("day")}`
}

function formatTime(minuteOfDay: number) {
  const hours = Math.floor(minuteOfDay / 60)
  const minutes = minuteOfDay % 60

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function toMinuteOfDay(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

function localDateTime(value: string | null) {
  if (!value) return ""

  const date = new Date(value)

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16)
}

function formatDeadline(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
  })
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="absolute inset-0 z-50 bg-black/60 flex items-end">
      <div className="bg-card w-full rounded-t-3xl p-5 max-h-[90%] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">{title}</h2>

          <button onClick={onClose} aria-label="Fechar">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}

export function HabitsGoalsScreen({ initialTab = "Hábitos" }: { initialTab?: Tab }) {
  const {
    habits,
    goals,
    categories,
    tasks,
    loading,
    busy,
    error,
    reload,
    createHabit,
    updateHabit,
    deleteHabit,
    logHabit,
    createGoal,
    updateGoal,
    deleteGoal,
    toggleGoal,
    createMilestone,
    updateMilestone,
    deleteMilestone,
  } = useHabitsGoals()

  const { user } = useAuth()

  const today = todayDate(
    user?.timezone ?? "America/Sao_Paulo"
  )

  const [activeTab, setActiveTab] = useState<Tab>(initialTab)

  const [modal, setModal] = useState<
    "habit" | "goal" | "milestone" | "log" | null
  >(null)

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)

  const [editingMilestone, setEditingMilestone] =
    useState<GoalMilestone | null>(null)

  const [milestoneGoalId, setMilestoneGoalId] = useState("")
  const [expandedGoals, setExpandedGoals] = useState<string[]>([])

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [icon, setIcon] = useState("🎯")
  const [weekdays, setWeekdays] = useState<number[]>(weekDays)

  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState("")
  const [targetAmount, setTargetAmount] = useState("1")
  const [unit, setUnit] = useState("")

  const [schedules, setSchedules] = useState<
    { time: string; duration: string }[]
  >([])

  const [dueAt, setDueAt] = useState("")
  const [linkedTaskId, setLinkedTaskId] = useState("")
  const [logAmount, setLogAmount] = useState("0")
  const [logDate, setLogDate] = useState(today)

  const [formError, setFormError] = useState<string | null>(null)

  const todayHabits = habits.filter(
    (h) => h.stats.scheduledToday
  )

  const habitsDone = todayHabits.filter(
    (h) => h.stats.completedToday
  ).length

  const expected = habits.reduce(
    (sum, h) => sum + h.stats.weeklyExpected, 0
  )

  const completed = habits.reduce(
    (sum, h) => sum + h.stats.weeklyCompleted, 0
  )

  const consistency = expected
    ? Math.round(completed / expected * 100)
    : 0

  const streak = Math.max(
    0, ...habits.map((h) => h.stats.currentStreak)
  )

  const bestStreak = Math.max(
    0, ...habits.map((h) => h.stats.bestStreak)
  )

  const activeGoals = goals.filter((g) => !g.completedAt)
  const completedGoals = goals.filter((g) => g.completedAt)

  function closeModal() {
    if (busy) return
    setModal(null)
    setFormError(null)
  }

  function openHabit(habit?: Habit) {
    setEditingHabit(habit ?? null)
    setName(habit?.name ?? "")
    setDescription(habit?.description ?? "")
    setCategoryId(habit?.categoryId ?? "")
    setIcon(habit?.icon ?? "🎯")
    setWeekdays(habit?.weekdays ?? [...weekDays])
    setStartDate(habit?.startDate.slice(0, 10) ?? today)
    setEndDate(habit?.endDate?.slice(0, 10) ?? "")
    setTargetAmount(String(habit?.targetAmount ?? 1))
    setUnit(habit?.unit ?? "")

    setSchedules(
      habit?.schedules.map((s) => ({
        time: formatTime(s.minuteOfDay),
        duration: String(s.durationMinutes),
      })) ?? []
    )

    setFormError(null)
    setModal("habit")
  }

  function openGoal(goal?: Goal) {
    setEditingGoal(goal ?? null)
    setName(goal?.title ?? "")
    setDescription(goal?.description ?? "")
    setCategoryId(goal?.categoryId ?? "")
    setDueAt(localDateTime(goal?.dueAt ?? null))
    setFormError(null)
    setModal("goal")
  }

  function openMilestone(
    goalId: string,
    milestone?: GoalMilestone
  ) {
    setMilestoneGoalId(goalId)
    setEditingMilestone(milestone ?? null)
    setName(milestone?.title ?? "")
    setLinkedTaskId(milestone?.taskId ?? "")
    setFormError(null)
    setModal("milestone")
  }

  function openLog(habit: Habit, date = today) {
    setEditingHabit(habit)
    setLogDate(date)

    const log = habit.logs.find(
      (l) => l.date.slice(0, 10) === date
    )

    setLogAmount(String(log?.amount ?? 0))
    setFormError(null)
    setModal("log")
  }

  function toggleWeekday(day: number) {
    setWeekdays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day]
    )
  }

  function toggleExpanded(id: string) {
    setExpandedGoals((prev) =>
      prev.includes(id)
        ? prev.filter((g) => g !== id)
        : [...prev, id]
    )
  }

  async function saveHabit() {
    const amount = Number(targetAmount)

    if (
      !name.trim() ||
      !weekdays.length ||
      !startDate ||
      !Number.isFinite(amount) ||
      amount < 0.01
    ) {
      setFormError("Preencha os campos obrigatórios.")
      return
    }

    if (endDate && endDate < startDate) {
      setFormError("A data final deve ser posterior à inicial.")
      return
    }

    if (
      schedules.some((s) =>
        !s.time ||
        !Number.isInteger(Number(s.duration)) ||
        Number(s.duration) < 1 ||
        Number(s.duration) > 1440
      )
    ) {
      setFormError("Verifique os horários e durações.")
      return
    }

    const data = {
      name: name.trim(),
      description: description.trim() || null,
      icon,
      weekdays,
      startDate,
      endDate: endDate || null,
      targetAmount: amount,
      unit: unit.trim() || null,
      categoryId: categoryId || null,
      schedules: schedules.map((s) => ({
        minuteOfDay: toMinuteOfDay(s.time),
        durationMinutes: Number(s.duration),
      })),
    }

    const success = editingHabit
      ? await updateHabit(editingHabit.id, data)
      : await createHabit(data)

    if (success) setModal(null)
  }

  async function saveGoal() {
    if (!name.trim()) {
      setFormError("Informe o título da meta.")
      return
    }

    const data = {
      title: name.trim(),
      description: description.trim() || null,
      categoryId: categoryId || null,
      dueAt: dueAt ? new Date(dueAt).toISOString() : null,
    }

    const success = editingGoal
      ? await updateGoal(editingGoal.id, data)
      : await createGoal(data)

    if (success) setModal(null)
  }

  async function saveMilestone() {
    if (!name.trim()) {
      setFormError("Informe o título da etapa.")
      return
    }

    const data = {
      title: name.trim(),
      taskId: linkedTaskId || null,
    }

    const success = editingMilestone
      ? await updateMilestone(
          milestoneGoalId,
          editingMilestone.id,
          data
        )
      : await createMilestone(milestoneGoalId, data)

    if (success) setModal(null)
  }

  async function saveLog() {
    if (!editingHabit) return

    const amount = Number(logAmount)

    if (
      !logAmount.trim() ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setFormError("Informe uma quantidade válida.")
      return
    }

    const success = await logHabit(
      editingHabit.id,
      logDate,
      amount
    )

    if (success) setModal(null)
  }

  function toggleHabit(habit: Habit) {
    if (!habit.stats.scheduledToday) return

    void logHabit(
      habit.id,
      today,
      habit.stats.completedToday ? 0 : habit.targetAmount
    )
  }

  const categorySelect = (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">
        Categoria
      </span>

      <select
        className={inputClass}
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value)}
      >
        <option value="">Sem categoria</option>

        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="relative flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto scrollbar-hide">

        {/* Header */}
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">
                {activeTab}
              </h1>

              <p className="text-xs text-muted-foreground">
                {activeTab === "Hábitos"
                  ? `${habitsDone} de ${todayHabits.length} completados hoje`
                  : activeTab === "Metas"
                    ? `${activeGoals.length} metas ativas`
                    : "Seu histórico de conquistas"}
              </p>
            </div>

            {activeTab !== "Conquistas" && (
              <button
                disabled={busy || loading}
                onClick={() =>
                  activeTab === "Hábitos"
                    ? openHabit()
                    : openGoal()
                }
                className="size-9 rounded-xl bg-primary flex items-center justify-center"
                aria-label="Adicionar"
              >
                <Plus className="size-4 text-primary-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 mb-4">
          <div className="flex bg-muted rounded-xl p-1 gap-1">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-semibold",
                  activeTab === tab
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <p className="text-center text-sm text-muted-foreground py-8">
            Carregando...
          </p>
        )}

        {error && (
          <div className="mx-5 mb-4 p-3 bg-red-500/10 text-red-400 rounded-xl text-xs">
            {error}

            <button
              onClick={() => void reload()}
              className="block underline mt-2"
            >
              Atualizar dados
            </button>
          </div>
        )}

        {/* HÁBITOS */}
        {!loading && activeTab === "Hábitos" && (
          <>
            <div className="px-5 mb-4">
              <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1.5">
                    Consistência semanal
                  </p>

                  <Progress value={consistency} className="h-2" />

                  <p className="text-xs text-muted-foreground mt-1">
                    {consistency}% esta semana
                  </p>
                </div>

                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Flame className="size-4 text-orange-400" />
                    <span className="text-xl font-bold">
                      {streak}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    streak
                  </p>
                </div>

                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Trophy className="size-4 text-yellow-400" />
                    <span className="text-xl font-bold">
                      {bestStreak}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    recorde
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 flex flex-col gap-3 mb-6">
              {!habits.length && (
                <div className="border border-dashed border-border rounded-2xl p-6 text-center">
                  <Flame className="size-8 mx-auto text-muted-foreground mb-3" />

                  <p className="text-sm font-semibold">
                    Nenhum hábito cadastrado
                  </p>

                  <p className="text-xs text-muted-foreground mt-1 mb-4">
                    Comece com pequenas ações diárias.
                  </p>

                  <button
                    onClick={() => openHabit()}
                    className={primaryButton}
                  >
                    Criar primeiro hábito
                  </button>
                </div>
              )}

              {habits.map((habit) => {
                const stats = habit.stats

                const progress = Math.min(
                  100,
                  stats.todayAmount / habit.targetAmount * 100
                )

                return (
                  <div
                    key={habit.id}
                    className="bg-card border border-border rounded-2xl p-4"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <button
                        disabled={busy || !stats.scheduledToday}
                        onClick={() => toggleHabit(habit)}
                        className={cn(
                          "size-12 rounded-2xl text-2xl flex items-center justify-center border",
                          stats.completedToday
                            ? "bg-green-500/20 border-green-500/40"
                            : "bg-muted border-border"
                        )}
                      >
                        {habit.icon ?? "🎯"}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">
                            {habit.name}
                          </p>

                          {stats.completedToday && (
                            <Check className="size-4 text-green-400" />
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {habit.category?.name ?? "Sem categoria"}
                        </p>

                        {!stats.scheduledToday && (
                          <p className="text-xs text-muted-foreground">
                            Não programado para hoje
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="flex items-center gap-1 justify-end">
                          <Flame className="size-3.5 text-orange-400" />

                          <span className="text-sm font-bold text-orange-400">
                            {stats.currentStreak}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground">
                          recorde: {stats.bestStreak}
                        </p>
                      </div>
                    </div>

                    {habit.description && (
                      <p className="text-xs text-muted-foreground mb-3">
                        {habit.description}
                      </p>
                    )}

                    {stats.scheduledToday && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-muted-foreground">
                            {stats.todayAmount}/{habit.targetAmount}
                            {" "}{habit.unit ?? ""}
                          </span>

                          <button
                            disabled={busy}
                            onClick={() => openLog(habit)}
                            className="text-xs text-primary"
                          >
                            Registrar
                          </button>
                        </div>

                        <Progress value={progress} className="h-1.5" />

                        {habit.targetAmount > 1 && (
                          <div className="flex gap-2 mt-2">
                            <button
                              disabled={busy}
                              onClick={() =>
                                void logHabit(
                                  habit.id,
                                  today,
                                  Math.max(0, stats.todayAmount - 1)
                                )
                              }
                              className="flex-1 bg-muted rounded-lg py-2 flex justify-center"
                            >
                              <Minus className="size-4" />
                            </button>

                            <button
                              disabled={busy}
                              onClick={() =>
                                void logHabit(
                                  habit.id,
                                  today,
                                  stats.todayAmount + 1
                                )
                              }
                              className="flex-1 bg-primary/15 text-primary rounded-lg py-2 flex justify-center"
                            >
                              <Plus className="size-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Histórico semanal */}
                    <div className="flex gap-1.5">
                      {stats.history.map((day, index) => (
                        <button
                          key={day.date}
                          disabled={
                            busy ||
                            day.isFuture ||
                            !day.scheduled
                          }
                          onClick={() => openLog(habit, day.date)}
                          className="flex flex-col items-center gap-1 flex-1"
                        >
                          <div
                            className={cn(
                              "size-6 rounded-md flex items-center justify-center",
                              day.completed
                                ? "bg-green-500"
                                : day.scheduled
                                  ? "bg-muted"
                                  : "border border-dashed border-border",
                              day.isFuture && "opacity-30"
                            )}
                          >
                            {day.completed && (
                              <Check className="size-3 text-white" />
                            )}
                          </div>

                          <span className="text-xs text-muted-foreground">
                            {weekLabels[index]}
                          </span>
                        </button>
                      ))}
                    </div>

                    {habit.schedules.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {habit.schedules.map((schedule) => (
                          <span
                            key={schedule.id}
                            className="flex items-center gap-1 text-xs text-muted-foreground"
                          >
                            <Clock className="size-3" />

                            {formatTime(schedule.minuteOfDay)}
                            {" · "}
                            {schedule.durationMinutes}min
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end gap-3 mt-3 pt-3 border-t border-border">
                      <button
                        disabled={busy}
                        onClick={() => openHabit(habit)}
                        aria-label="Editar hábito"
                      >
                        <Pencil className="size-4 text-muted-foreground" />
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Excluir este hábito?")) {
                            void deleteHabit(habit.id)
                          }
                        }}
                        aria-label="Excluir hábito"
                      >
                        <Trash2 className="size-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* METAS */}
        {!loading && activeTab === "Metas" && (
          <div className="px-5 flex flex-col gap-3 mb-6">
            <div className="grid grid-cols-3 gap-2 mb-2">
              {[
                {
                  label: "Ativas",
                  value: activeGoals.length,
                  Icon: Target,
                },
                {
                  label: "Concluídas",
                  value: completedGoals.length,
                  Icon: Check,
                },
                {
                  label: "Total",
                  value: goals.length,
                  Icon: Trophy,
                },
              ].map(({ label, value, Icon }) => (
                <div
                  key={label}
                  className="bg-card border border-border rounded-2xl p-3 text-center"
                >
                  <Icon className="size-4 mx-auto mb-1 text-primary" />

                  <p className="text-lg font-bold">{value}</p>

                  <p className="text-xs text-muted-foreground">
                    {label}
                  </p>
                </div>
              ))}
            </div>

            {!goals.length && (
              <div className="border border-dashed border-border rounded-2xl p-6 text-center">
                <Target className="size-8 mx-auto text-muted-foreground mb-3" />

                <p className="text-sm font-semibold">
                  Nenhuma meta cadastrada
                </p>

                <button
                  onClick={() => openGoal()}
                  className={cn(primaryButton, "mt-4")}
                >
                  Criar primeira meta
                </button>
              </div>
            )}

            {goals.map((goal) => {
              const expanded = expandedGoals.includes(goal.id)

              return (
                <div
                  key={goal.id}
                  className="bg-card border border-border rounded-2xl p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <p className="text-sm font-semibold">
                        {goal.title}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <Badge className="bg-primary/15 text-primary border-none">
                          {goal.category?.name ?? "Sem categoria"}
                        </Badge>

                        {goal.dueAt && (
                          <span className="text-xs text-muted-foreground">
                            até {formatDeadline(goal.dueAt)}
                          </span>
                        )}

                        {goal.completedAt && (
                          <span className="text-xs text-green-400">
                            Concluída
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right ml-2">
                      <p className="text-2xl font-bold text-primary">
                        {goal.progress}%
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {goal.completedMilestones}/{goal.totalMilestones} passos
                      </p>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="text-xs text-muted-foreground mb-3">
                      {goal.description}
                    </p>
                  )}

                  <Progress
                    value={goal.progress}
                    className="h-2 mb-3"
                  />

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => toggleExpanded(goal.id)}
                      className="flex items-center gap-1 text-xs text-primary"
                    >
                      {expanded ? "Ocultar etapas" : "Ver etapas"}

                      {expanded
                        ? <ChevronUp className="size-4" />
                        : <ChevronDown className="size-4" />}
                    </button>

                    <div className="flex gap-3">
                      <button
                        disabled={busy}
                        onClick={() => openGoal(goal)}
                        aria-label="Editar meta"
                      >
                        <Pencil className="size-4 text-muted-foreground" />
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Excluir esta meta?")) {
                            void deleteGoal(goal.id)
                          }
                        }}
                        aria-label="Excluir meta"
                      >
                        <Trash2 className="size-4 text-red-400" />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-border mt-3 pt-3">
                      <div className="flex flex-col gap-2">
                        {goal.milestones.map((milestone) => (
                          <div
                            key={milestone.id}
                            className="flex items-center gap-2 bg-muted rounded-xl p-3"
                          >
                            <button
                              disabled={busy || Boolean(goal.completedAt)}
                              onClick={() =>
                                void updateMilestone(
                                  goal.id,
                                  milestone.id,
                                  {
                                    completed: !milestone.completedAt,
                                  }
                                )
                              }
                              className={cn(
                                "size-5 rounded-full border-2 flex items-center justify-center shrink-0",
                                milestone.completedAt
                                  ? "bg-green-500 border-green-500"
                                  : "border-muted-foreground"
                              )}
                            >
                              {milestone.completedAt && (
                                <Check className="size-3 text-white" />
                              )}
                            </button>

                            <div className="flex-1 min-w-0">
                              <p
                                className={cn(
                                  "text-xs font-medium",
                                  milestone.completedAt && "line-through text-muted-foreground"
                                )}
                              >
                                {milestone.title}
                              </p>

                              {milestone.task && (
                                <p className="text-xs text-primary mt-1">
                                  Tarefa: {milestone.task.title}
                                </p>
                              )}
                            </div>

                            {!goal.completedAt && (
                              <>
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    openMilestone(goal.id, milestone)
                                  }
                                >
                                  <Pencil className="size-3.5 text-muted-foreground" />
                                </button>

                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    void deleteMilestone(goal.id, milestone.id)
                                  }
                                >
                                  <Trash2 className="size-3.5 text-red-400" />
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>

                      {!goal.completedAt && (
                        <button
                          disabled={busy}
                          onClick={() => openMilestone(goal.id)}
                          className="flex items-center gap-1 text-xs text-primary mt-3"
                        >
                          <Plus className="size-4" />
                          Adicionar etapa
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    disabled={
                      busy ||
                      (
                        !goal.completedAt &&
                        goal.completedMilestones !== goal.totalMilestones
                      )
                    }
                    onClick={() => void toggleGoal(goal)}
                    className={cn(
                      "w-full mt-4 rounded-xl py-2 text-xs font-semibold disabled:opacity-40",
                      goal.completedAt
                        ? "bg-muted text-muted-foreground"
                        : "bg-green-500/15 text-green-400"
                    )}
                  >
                    {goal.completedAt
                      ? "Reabrir meta"
                      : "Concluir meta"}
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {/* CONQUISTAS */}
        {activeTab === "Conquistas" && <AchievementsPanel />}

      </div>

      {/* MODAIS */}
      {modal && (
        <Modal
          title={
            modal === "habit"
              ? editingHabit ? "Editar hábito" : "Novo hábito"
              : modal === "goal"
                ? editingGoal ? "Editar meta" : "Nova meta"
                : modal === "milestone"
                  ? editingMilestone ? "Editar etapa" : "Nova etapa"
                  : "Registrar progresso"
          }
          onClose={closeModal}
        >
          {(error || formError) && (
            <p className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl mb-4">
              {formError ?? error}
            </p>
          )}

          <div className="flex flex-col gap-4">

            {modal !== "log" && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">
                  {modal === "habit" ? "Nome" : "Título"}
                </span>

                <input
                  className={inputClass}
                  value={name}
                  maxLength={200}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Digite aqui..."
                />
              </label>
            )}

            {(modal === "habit" || modal === "goal") && (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    Descrição
                  </span>

                  <textarea
                    className={inputClass}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                  />
                </label>

                {categorySelect}
              </>
            )}

            {modal === "habit" && (
              <>
                <div>
                  <p className="text-xs text-muted-foreground mb-2">
                    Ícone
                  </p>

                  <div className="grid grid-cols-5 gap-2">
                    {habitIcons.map((item) => (
                      <button
                        key={item}
                        onClick={() => setIcon(item)}
                        className={cn(
                          "rounded-xl p-2 text-xl border",
                          icon === item
                            ? "bg-primary/15 border-primary"
                            : "bg-muted border-border"
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-2">
                    Dias da semana
                  </p>

                  <div className="flex gap-1">
                    {weekDays.map((day, index) => (
                      <button
                        key={day}
                        onClick={() => toggleWeekday(day)}
                        className={cn(
                          "flex-1 py-2 rounded-lg text-xs font-medium",
                          weekdays.includes(day)
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {weekLabels[index]}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    Data de início
                  </span>

                  <input
                    type="date"
                    className={inputClass}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    Data final (opcional)
                  </span>

                  <input
                    type="date"
                    className={inputClass}
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      Quantidade diária
                    </span>

                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      className={inputClass}
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      Unidade
                    </span>

                    <input
                      className={inputClass}
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="Litros, páginas..."
                    />
                  </label>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">
                      Horários
                    </span>

                    <button
                      onClick={() =>
                        setSchedules((prev) => [
                          ...prev,
                          { time: "08:00", duration: "5" },
                        ])
                      }
                      className="text-xs text-primary flex items-center gap-1"
                    >
                      <Plus className="size-3.5" />
                      Adicionar
                    </button>
                  </div>

                  {schedules.map((schedule, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 mb-2"
                    >
                      <input
                        type="time"
                        className={cn(inputClass, "flex-1 min-w-0")}
                        value={schedule.time}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((s, i) =>
                              i === index
                                ? { ...s, time: e.target.value }
                                : s
                            )
                          )
                        }
                      />

                      <input
                        type="number"
                        min="1"
                        className={cn(inputClass, "w-20")}
                        value={schedule.duration}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((s, i) =>
                              i === index
                                ? { ...s, duration: e.target.value }
                                : s
                            )
                          )
                        }
                      />

                      <span className="text-xs text-muted-foreground">
                        min
                      </span>

                      <button
                        onClick={() =>
                          setSchedules((prev) =>
                            prev.filter((_, i) => i !== index)
                          )
                        }
                      >
                        <Trash2 className="size-4 text-red-400" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  disabled={busy}
                  onClick={() => void saveHabit()}
                  className={primaryButton}
                >
                  {busy ? "Salvando..." : "Salvar hábito"}
                </button>
              </>
            )}

            {modal === "goal" && (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <CalendarDays className="size-3" />
                    Prazo
                  </span>

                  <input
                    type="datetime-local"
                    className={inputClass}
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                  />
                </label>

                <button
                  disabled={busy}
                  onClick={() => void saveGoal()}
                  className={primaryButton}
                >
                  {busy ? "Salvando..." : "Salvar meta"}
                </button>
              </>
            )}

            {modal === "milestone" && (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    Vincular tarefa existente (opcional)
                  </span>

                  <select
                    className={inputClass}
                    value={linkedTaskId}
                    onChange={(e) => setLinkedTaskId(e.target.value)}
                  >
                    <option value="">Nenhuma tarefa</option>

                    {tasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  disabled={busy}
                  onClick={() => void saveMilestone()}
                  className={primaryButton}
                >
                  {busy ? "Salvando..." : "Salvar etapa"}
                </button>
              </>
            )}

            {modal === "log" && editingHabit && (
              <>
                <div>
                  <p className="text-sm font-semibold">
                    {editingHabit.name}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {logDate.split("-").reverse().join("/")}
                  </p>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    Quantidade realizada
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="any"
                    className={inputClass}
                    value={logAmount}
                    onChange={(e) => setLogAmount(e.target.value)}
                  />
                </label>

                <p className="text-xs text-muted-foreground">
                  Objetivo: {editingHabit.targetAmount}
                  {" "}{editingHabit.unit ?? ""}
                </p>

                <button
                  onClick={() =>
                    setLogAmount(String(editingHabit.targetAmount))
                  }
                  className="bg-green-500/15 text-green-400 rounded-xl py-2 text-sm"
                >
                  Marcar como concluído
                </button>

                <button
                  disabled={busy}
                  onClick={() => void saveLog()}
                  className={primaryButton}
                >
                  {busy ? "Salvando..." : "Salvar registro"}
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
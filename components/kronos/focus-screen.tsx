"use client"

import { useState, useEffect, useRef } from "react"
import {
  Play, Pause, RotateCcw, Check,
  ChevronRight, Bot, SkipForward, ArrowLeft,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { tasksApi } from "@/lib/api/tasks"
import { focusApi } from "@/lib/api/focus"

import type { Task } from "@/lib/types/task"
import type {
  FocusSession,
  FocusPhase,
} from "@/lib/types/focus"

interface FocusScreenProps {
  taskId: string | null
  onNavigate: (s: string, taskId?: string) => void
}

const durations = {
  FOCUS: 25 * 60,
  BREAK: 5 * 60,
}

function remainingSeconds(session: FocusSession) {
  const additional =
    session.status === "RUNNING" && session.lastResumedAt
      ? Math.max(
          0,
          Math.floor(
            (Date.now() -
              new Date(session.lastResumedAt).getTime()) / 1000
          )
        )
      : 0

  return Math.max(
    0,
    session.plannedSeconds -
      session.elapsedSeconds -
      additional
  )
}

export function FocusScreen({
  taskId,
  onNavigate,
}: FocusScreenProps) {
  const [task, setTask] = useState<Task | null>(null)
  const [session, setSession] = useState<FocusSession | null>(null)
  const [phase, setPhase] = useState<FocusPhase>("FOCUS")
  const [seconds, setSeconds] = useState(durations.FOCUS)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const actionLock = useRef(false)
  const completionAttempt = useRef<string | null>(null)

  const running = session?.status === "RUNNING"

  const subtasks = task?.subtasks ?? []
  const doneTasks = subtasks.filter(
    (sub) => sub.completedAt
  ).length

  const totalTasks = subtasks.length

  const taskProgress = totalTasks
    ? (doneTasks / totalTasks) * 100
    : 0

  const activeTask = subtasks.find(
    (sub) => !sub.completedAt
  )

  const totalSeconds =
    session?.plannedSeconds ?? durations[phase]

  const progress =
    ((totalSeconds - seconds) / totalSeconds) * 100

  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60

  const differentTask =
    session !== null && session.taskId !== taskId

  function applySession(value: FocusSession | null) {
    setSession(value)

    if (value) {
      setPhase(value.phase)
      setSeconds(remainingSeconds(value))
    }
  }

  // Carregar tarefa e recuperar sessão ativa
  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const [loadedTask, activeSession] =
          await Promise.all([
            taskId ? tasksApi.get(taskId) : Promise.resolve(null),
            focusApi.active(),
          ])

        if (cancelled) return

        setTask(loadedTask)
        applySession(activeSession)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Erro ao carregar modo foco"
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [taskId])

  // Atualizar cronômetro com base no horário do servidor
  useEffect(() => {
    if (!session || session.status !== "RUNNING") return

    const interval = setInterval(() => {
      setSeconds(remainingSeconds(session))
    }, 250)

    return () => clearInterval(interval)
  }, [session])

  async function runAction(action: () => Promise<void>) {
    if (actionLock.current) return

    actionLock.current = true
    setBusy(true)
    setError(null)

    try {
      await action()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível realizar a operação"
      )
    } finally {
      actionLock.current = false
      setBusy(false)
    }
  }

  // Finalizar automaticamente quando o tempo acabar
  useEffect(() => {
    if (
      !session ||
      session.status !== "RUNNING" ||
      seconds > 0 ||
      busy ||
      completionAttempt.current === session.id
    ) {
      return
    }

    completionAttempt.current = session.id

    void runAction(async () => {
      await focusApi.complete(session.id)

      const nextPhase =
        session.phase === "FOCUS" ? "BREAK" : "FOCUS"

      setSession(null)
      setPhase(nextPhase)
      setSeconds(durations[nextPhase])
    })
  }, [seconds, session, busy])

  function toggleTimer() {
    void runAction(async () => {
      if (differentTask) return

      if (session?.status === "RUNNING") {
        const updated = await focusApi.pause(session.id)

        if (updated.status === "COMPLETED") {
          const nextPhase =
            updated.phase === "FOCUS" ? "BREAK" : "FOCUS"

          setSession(null)
          setPhase(nextPhase)
          setSeconds(durations[nextPhase])
        } else {
          applySession(updated)
        }

        return
      }

      let current = session

      if (!current) {
        current = await focusApi.create({
          phase,
          plannedSeconds: durations[phase],
          ...(taskId ? { taskId } : {}),
          ...(phase === "FOCUS" && activeTask
            ? { subtaskId: activeTask.id }
            : {}),
        })

        applySession(current)
      }

      const updated = await focusApi.resume(current.id)
      applySession(updated)
    })
  }

  function changePhase(nextPhase: FocusPhase) {
    void runAction(async () => {
      if (session) {
        await focusApi.cancel(session.id)
      }

      setSession(null)
      setPhase(nextPhase)
      setSeconds(durations[nextPhase])
      completionAttempt.current = null
    })
  }

  function resetTimer() {
    changePhase(phase)
  }

  function skipPhase() {
    changePhase(phase === "FOCUS" ? "BREAK" : "FOCUS")
  }

  function toggleSubtask(subtaskId: string) {
    if (!task) return

    const subtask = task.subtasks.find(
      (sub) => sub.id === subtaskId
    )

    if (!subtask) return

    void runAction(async () => {
      const updated = await tasksApi.updateSubtask(
        task.id,
        subtaskId,
        {
          completed: !subtask.completedAt,
        }
      )

      setTask((previous) =>
        previous
          ? {
              ...previous,
              subtasks: previous.subtasks.map((sub) =>
                sub.id === subtaskId ? updated : sub
              ),
            }
          : previous
      )
    })
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Carregando modo foco...
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">

      {/* Header */}
      <div className="px-5 pt-5 pb-3">
        <button
          onClick={() => onNavigate("tasks")}
          className="flex items-center gap-1 text-xs text-muted-foreground mb-3"
        >
          <ArrowLeft className="size-3.5" />
          Voltar para tarefas
        </button>

        <Badge className="bg-primary/15 text-primary border-none rounded-full text-xs mb-2">
          Modo Foco
        </Badge>

        <h1 className="text-lg font-bold text-foreground">
          {task?.title ?? "Sessão de foco livre"}
        </h1>

        {task && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {task.category?.name ?? "Sem categoria"}
            {task.estimatedMinutes
              ? ` · ${task.estimatedMinutes} min estimados`
              : ""}
          </p>
        )}
      </div>

      {/* Errors */}
      {error && (
        <div className="mx-5 mb-4 p-3 rounded-xl bg-red-500/10 text-red-400 text-xs">
          {error}

          {session?.status === "RUNNING" && seconds === 0 && (
            <button
              className="block underline mt-2"
              onClick={() => {
                completionAttempt.current = null

                void runAction(async () => {
                  const active = await focusApi.active()
                  applySession(active)

                  if (!active) {
                    setSeconds(durations[phase])
                  }
                })
              }}
            >
              Sincronizar sessão
            </button>
          )}
        </div>
      )}

      {/* Existing session for another task */}
      {differentTask && (
        <div className="mx-5 mb-4 p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10">
          <p className="text-xs text-yellow-500">
            Existe uma sessão ativa associada a outra tarefa
            ou ao modo foco livre.
          </p>

          <button
            disabled={busy}
            onClick={() => {
              if (session?.taskId) {
                onNavigate("focus", session.taskId)
              } else {
                onNavigate("focus")
              }
            }}
            className="block text-xs text-primary mt-3"
          >
            Acessar sessão ativa
          </button>

          <button
            disabled={busy}
            onClick={() => changePhase("FOCUS")}
            className="block text-xs text-red-400 mt-2"
          >
            Cancelar sessão anterior
          </button>
        </div>
      )}

      {/* Timer */}
      <div className="px-5 mb-5">
        <div className="bg-card border border-border rounded-3xl p-6 flex flex-col items-center gap-4">

          {/* Phase selector */}
          <div className="flex bg-muted rounded-xl p-1 gap-1 w-full">
            {(["FOCUS", "BREAK"] as const).map((p) => (
              <button
                key={p}
                disabled={busy || differentTask}
                onClick={() => {
                  if (p !== phase) changePhase(p)
                }}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-semibold",
                  phase === p
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                {p === "FOCUS"
                  ? "Foco · 25min"
                  : "Pausa · 5min"}
              </button>
            ))}
          </div>

          {/* Circular timer */}
          <div className="relative flex items-center justify-center">
            <svg
              width="160"
              height="160"
              className="-rotate-90"
            >
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeOpacity=".08"
                strokeWidth="8"
              />

              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="oklch(0.65 0.22 255)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={
                  2 * Math.PI * 70 *
                  (1 - progress / 100)
                }
                className="transition-all duration-1000"
              />
            </svg>

            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-bold font-mono tabular-nums">
                {String(minutes).padStart(2, "0")}:
                {String(secs).padStart(2, "0")}
              </span>

              <span className="text-xs text-muted-foreground mt-1">
                {running
                  ? "em andamento"
                  : session
                    ? "pausado"
                    : "pronto para iniciar"}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4">
            <button
              disabled={busy || differentTask}
              onClick={resetTimer}
              aria-label="Reiniciar cronômetro"
              className="size-10 rounded-xl bg-muted flex items-center justify-center disabled:opacity-40"
            >
              <RotateCcw className="size-4 text-muted-foreground" />
            </button>

            <button
              disabled={busy || differentTask || Boolean(taskId && !task)}
              onClick={toggleTimer}
              aria-label={running ? "Pausar" : "Iniciar"}
              className="size-16 rounded-2xl bg-primary flex items-center justify-center kronos-glow-blue disabled:opacity-40"
            >
              {running ? (
                <Pause className="size-6 text-primary-foreground" />
              ) : (
                <Play className="size-6 text-primary-foreground ml-0.5" />
              )}
            </button>

            <button
              disabled={busy || differentTask}
              onClick={skipPhase}
              aria-label="Pular etapa"
              className="size-10 rounded-xl bg-muted flex items-center justify-center disabled:opacity-40"
            >
              <SkipForward className="size-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>

      {/* Next action */}
      {activeTask && (
        <div className="px-5 mb-4">
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex items-start gap-3">
            <div className="size-8 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <ChevronRight className="size-4 text-primary" />
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold text-primary mb-0.5">
                Próxima ação sugerida
              </p>

              <p className="text-sm font-medium">
                {activeTask.title}
              </p>

              {activeTask.estimatedMinutes && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Estimado: {activeTask.estimatedMinutes} min
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtasks */}
      {task && (
        <div className="px-5 mb-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold">
              Subtarefas
            </h2>

            <span className="text-xs text-muted-foreground">
              {doneTasks}/{totalTasks}
            </span>
          </div>

          <Progress
            value={taskProgress}
            className="h-1.5 mb-4"
          />

          {totalTasks === 0 && (
            <p className="text-xs text-muted-foreground mb-4">
              Esta tarefa não possui subtarefas.
            </p>
          )}

          <div className="flex flex-col gap-2 mb-6">
            {subtasks.map((sub) => {
              const done = Boolean(sub.completedAt)

              return (
                <button
                  key={sub.id}
                  disabled={busy}
                  onClick={() => toggleSubtask(sub.id)}
                  className={cn(
                    "flex items-center gap-3 p-3.5 rounded-2xl border text-left",
                    done
                      ? "bg-green-500/10 border-green-500/25 opacity-60"
                      : "bg-card border-border"
                  )}
                >
                  <div
                    className={cn(
                      "size-5 rounded-full border-2 shrink-0 flex items-center justify-center",
                      done
                        ? "bg-green-500 border-green-500"
                        : "border-border"
                    )}
                  >
                    {done && (
                      <Check className="size-3 text-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        done && "line-through text-muted-foreground"
                      )}
                    >
                      {sub.title}
                    </p>

                    {sub.origin === "AI" && (
                      <span className="flex items-center gap-1 text-xs text-primary mt-1">
                        <Bot className="size-3" />
                        Gerado por IA
                      </span>
                    )}
                  </div>

                  {sub.estimatedMinutes && (
                    <span className="text-xs text-muted-foreground shrink-0">
                      {sub.estimatedMinutes} min
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
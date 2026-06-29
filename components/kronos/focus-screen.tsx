"use client"

import { useState, useEffect, useRef } from "react"
import { Play, Pause, RotateCcw, Check, ChevronRight, Sparkles, Bot, SkipForward } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

const focusTask = {
  title: "Criar poster do TCC",
  category: "Estudo",
  estimated: 90,
  subtasks: [
    { id: 1, title: "Definir título e tema", done: true, time: "15min" },
    { id: 2, title: "Escrever contexto e justificativa", done: false, time: "20min", active: true },
    { id: 3, title: "Descrever objetivo geral", done: false, time: "10min" },
    { id: 4, title: "Organizar análise de resultados", done: false, time: "20min" },
    { id: 5, title: "Inserir imagens do protótipo", done: false, time: "15min" },
    { id: 6, title: "Revisão final", done: false, time: "10min" },
  ],
}

const TOTAL_SECONDS = 25 * 60

export function FocusScreen() {
  const [running, setRunning] = useState(false)
  const [seconds, setSeconds] = useState(TOTAL_SECONDS)
  const [subtasks, setSubtasks] = useState(focusTask.subtasks)
  const [phase, setPhase] = useState<"focus" | "break">("focus")
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            setRunning(false)
            return TOTAL_SECONDS
          }
          return s - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running])

  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  const progress = ((TOTAL_SECONDS - seconds) / TOTAL_SECONDS) * 100

  const doneTasks = subtasks.filter((s) => s.done).length
  const totalTasks = subtasks.length
  const taskProgress = (doneTasks / totalTasks) * 100
  const activeTask = subtasks.find((s) => !s.done)

  function toggleSubtask(id: number) {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <Badge className="bg-[oklch(0.65_0.22_255/15%)] text-[oklch(0.65_0.22_255)] border-none rounded-full text-xs mb-2">
              Modo Foco
            </Badge>
            <h1 className="text-lg font-bold text-foreground text-balance leading-snug">{focusTask.title}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">{focusTask.category} · {focusTask.estimated} min estimado</p>
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="px-5 mb-5">
        <div className="bg-card border border-border rounded-3xl p-6 flex flex-col items-center gap-4">
          {/* Phase selector */}
          <div className="flex bg-muted rounded-xl p-1 gap-1 w-full">
            {(["focus", "break"] as const).map((p) => (
              <button
                key={p}
                onClick={() => { setPhase(p); setRunning(false); setSeconds(p === "focus" ? TOTAL_SECONDS : 5 * 60) }}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all",
                  phase === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                )}
              >
                {p === "focus" ? "Foco · 25min" : "Pausa · 5min"}
              </button>
            ))}
          </div>

          {/* Circular timer */}
          <div className="relative flex items-center justify-center">
            <svg width="160" height="160" className="-rotate-90">
              <circle
                cx="80" cy="80" r="70"
                fill="none" stroke="oklch(1 0 0 / 8%)" strokeWidth="8"
              />
              <circle
                cx="80" cy="80" r="70"
                fill="none"
                stroke="oklch(0.65 0.22 255)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 70}`}
                strokeDashoffset={`${2 * Math.PI * 70 * (1 - progress / 100)}`}
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-bold text-foreground font-mono tabular-nums">
                {String(minutes).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </span>
              <span className="text-xs text-muted-foreground mt-1">
                {running ? "em andamento" : "pausado"}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => { setSeconds(TOTAL_SECONDS); setRunning(false) }}
              className="size-10 rounded-xl bg-muted flex items-center justify-center"
            >
              <RotateCcw className="size-4 text-muted-foreground" />
            </button>
            <button
              onClick={() => setRunning((r) => !r)}
              className="size-16 rounded-2xl bg-primary flex items-center justify-center kronos-glow-blue"
            >
              {running ? <Pause className="size-6 text-primary-foreground" /> : <Play className="size-6 text-primary-foreground ml-0.5" />}
            </button>
            <button className="size-10 rounded-xl bg-muted flex items-center justify-center">
              <SkipForward className="size-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>

      {/* Current subtask highlight */}
      {activeTask && (
        <div className="px-5 mb-4">
          <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex items-start gap-3">
            <div className="size-8 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
              <Bot className="size-4 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-primary mb-0.5">Próxima ação sugerida</p>
              <p className="text-sm font-medium text-foreground">{activeTask.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Estimado: {activeTask.time}</p>
            </div>
            <ChevronRight className="size-4 text-primary flex-shrink-0 mt-1" />
          </div>
        </div>
      )}

      {/* Task progress */}
      <div className="px-5 mb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">Subtarefas</h2>
            <div className="flex items-center gap-1">
              <Sparkles className="size-3 text-primary" />
              <span className="text-xs text-primary font-medium">Gerado por IA</span>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">{doneTasks}/{totalTasks}</span>
        </div>
        <Progress value={taskProgress} className="h-1.5 mb-4" />

        <div className="flex flex-col gap-2 mb-6">
          {subtasks.map((sub, index) => (
            <button
              key={sub.id}
              onClick={() => toggleSubtask(sub.id)}
              className={cn(
                "flex items-center gap-3 p-3.5 rounded-2xl border transition-all text-left",
                sub.done
                  ? "bg-[oklch(0.65_0.16_155/10%)] border-[oklch(0.65_0.16_155/25%)] opacity-60"
                  : !subtasks.slice(0, index).every((s) => s.done)
                    ? "bg-card border-border opacity-40"
                    : "bg-card border-border hover:border-primary/30"
              )}
            >
              <div
                className={cn(
                  "size-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all",
                  sub.done
                    ? "bg-[oklch(0.65_0.16_155)] border-[oklch(0.65_0.16_155)]"
                    : "border-border"
                )}
              >
                {sub.done && <Check className="size-3 text-white" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm font-medium", sub.done ? "line-through text-muted-foreground" : "text-foreground")}>
                  {sub.title}
                </p>
              </div>
              <span className="text-xs text-muted-foreground flex-shrink-0">{sub.time}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

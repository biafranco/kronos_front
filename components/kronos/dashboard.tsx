"use client"

import { Bell, Flame, Plus, Timer, Calendar, Bot, Star, TrendingUp, ChevronRight, Clock } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

const priorityTasks = [
  { id: 1, title: "Revisar introdução da monografia", priority: "alta", category: "Estudo", time: "14:00", done: false, color: "bg-[oklch(0.65_0.22_255)]" },
  { id: 2, title: "Reunião de alinhamento do projeto", priority: "alta", category: "Trabalho", time: "15:30", done: false, color: "bg-[oklch(0.70_0.18_55)]" },
  { id: 3, title: "Enviar relatório semanal", priority: "média", category: "Trabalho", time: "18:00", done: true, color: "bg-[oklch(0.65_0.16_155)]" },
]

const habitItems = [
  { id: 1, name: "Beber água", done: true, streak: 12, icon: "💧" },
  { id: 2, name: "Meditação", done: true, streak: 7, icon: "🧘" },
  { id: 3, name: "Exercícios", done: false, streak: 4, icon: "🏃" },
  { id: 4, name: "Leitura", done: false, streak: 9, icon: "📖" },
]

const upcomingEvents = [
  { id: 1, title: "Aula de Cálculo III", time: "08:00", duration: "1h 30min", color: "bg-[oklch(0.62_0.18_230)]" },
  { id: 2, title: "Call com mentor", time: "11:00", duration: "45min", color: "bg-[oklch(0.65_0.20_300)]" },
]

export function Dashboard({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const todayHabits = habitItems.filter((h) => h.done).length
  const habitProgress = (todayHabits / habitItems.length) * 100

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-start justify-between">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Sábado, 21 Jun</p>
          <h1 className="text-xl font-bold text-foreground">
            Olá, <span className="text-primary">Lucas</span> 👋
          </h1>
          <p className="text-xs text-muted-foreground">Você tem 3 tarefas prioritárias hoje</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="relative size-9 rounded-xl bg-card border border-border flex items-center justify-center">
            <Bell className="size-4 text-muted-foreground" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[oklch(0.70_0.18_55)]" />
          </button>
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary/20 text-primary text-sm font-bold">L</AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* XP / Level bar */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-lg bg-[oklch(0.78_0.18_85/20%)] flex items-center justify-center">
                <Star className="size-3.5 text-[oklch(0.78_0.18_85)]" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Nível 12</p>
                <p className="text-xs font-semibold text-[oklch(0.78_0.18_85)]">Guardião do Tempo</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="size-3.5 text-[oklch(0.70_0.18_55)]" />
              <span className="text-xs font-bold text-[oklch(0.70_0.18_55)]">21 dias</span>
              <Badge className="text-xs rounded-full bg-[oklch(0.78_0.18_85/20%)] text-[oklch(0.78_0.18_85)] border-none px-2">
                1.840 XP
              </Badge>
            </div>
          </div>
          <Progress value={72} className="h-1.5 rounded-full" />
          <p className="text-xs text-muted-foreground mt-1">1.840 / 2.500 XP para o nível 13</p>
        </div>
      </div>

      {/* Suggested focus */}
      <div className="px-5 mb-4">
        <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex items-start gap-3">
          <div className="size-9 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Bot className="size-4 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-primary mb-0.5">Sugestão da IA Kronos</p>
            <p className="text-sm text-foreground leading-relaxed">
              Comece pela revisão da introdução — você tem 2h livres antes da reunião das 15h.
            </p>
          </div>
          <button
            onClick={() => onNavigate("focus")}
            className="size-8 rounded-xl bg-primary flex items-center justify-center flex-shrink-0"
          >
            <ChevronRight className="size-4 text-primary-foreground" />
          </button>
        </div>
      </div>

      {/* Quick actions */}
      <div className="px-5 mb-4">
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: Plus, label: "Tarefa", color: "text-[oklch(0.65_0.22_255)]", bg: "bg-[oklch(0.65_0.22_255/15%)]", screen: "tasks" },
            { icon: Timer, label: "Foco", color: "text-[oklch(0.78_0.18_85)]", bg: "bg-[oklch(0.78_0.18_85/15%)]", screen: "focus" },
            { icon: Calendar, label: "Agenda", color: "text-[oklch(0.62_0.18_230)]", bg: "bg-[oklch(0.62_0.18_230/15%)]", screen: "calendar" },
            { icon: Bot, label: "IA", color: "text-[oklch(0.65_0.20_300)]", bg: "bg-[oklch(0.65_0.20_300/15%)]", screen: "ai" },
          ].map(({ icon: Icon, label, color, bg, screen }) => (
            <button
              key={label}
              onClick={() => onNavigate(screen)}
              className="flex flex-col items-center gap-1.5 p-3 bg-card border border-border rounded-2xl"
            >
              <div className={cn("size-9 rounded-xl flex items-center justify-center", bg)}>
                <Icon className={cn("size-4", color)} />
              </div>
              <span className="text-xs text-muted-foreground font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Priority tasks */}
      <div className="px-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Tarefas Prioritárias</h2>
          <button onClick={() => onNavigate("tasks")} className="text-xs text-primary font-medium">Ver todas</button>
        </div>
        <div className="flex flex-col gap-2">
          {priorityTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                "bg-card border border-border rounded-2xl p-4 flex items-center gap-3 transition-all",
                task.done && "opacity-50"
              )}
            >
              <button
                className={cn(
                  "size-5 rounded-full border-2 flex-shrink-0 transition-all flex items-center justify-center",
                  task.done
                    ? "bg-[oklch(0.65_0.16_155)] border-[oklch(0.65_0.16_155)]"
                    : "border-border"
                )}
              >
                {task.done && <div className="size-2 rounded-full bg-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm font-medium truncate", task.done ? "line-through text-muted-foreground" : "text-foreground")}>
                  {task.title}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={cn("size-1.5 rounded-full", task.color)} />
                  <p className="text-xs text-muted-foreground">{task.category}</p>
                  <span className="text-xs text-muted-foreground">·</span>
                  <Clock className="size-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{task.time}</p>
                </div>
              </div>
              <Badge
                className={cn(
                  "text-xs rounded-full border-none px-2",
                  task.priority === "alta"
                    ? "bg-[oklch(0.62_0.22_25/15%)] text-[oklch(0.62_0.22_25)]"
                    : "bg-[oklch(0.78_0.18_85/15%)] text-[oklch(0.78_0.18_85)]"
                )}
              >
                {task.priority}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Today habits */}
      <div className="px-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Hábitos de Hoje</h2>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{todayHabits}/{habitItems.length}</span>
            <button onClick={() => onNavigate("habits")} className="text-xs text-primary font-medium">Ver todos</button>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Progress value={habitProgress} className="h-1.5 flex-1" />
            <span className="text-xs font-semibold text-foreground">{Math.round(habitProgress)}%</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {habitItems.map((habit) => (
              <div key={habit.id} className="flex flex-col items-center gap-1.5">
                <button
                  className={cn(
                    "size-12 rounded-2xl flex items-center justify-center text-xl transition-all",
                    habit.done
                      ? "bg-[oklch(0.65_0.16_155/20%)] border border-[oklch(0.65_0.16_155/40%)]"
                      : "bg-muted border border-border"
                  )}
                >
                  {habit.icon}
                </button>
                <p className="text-xs text-muted-foreground text-center leading-tight">{habit.name}</p>
                <div className="flex items-center gap-0.5">
                  <Flame className="size-2.5 text-[oklch(0.70_0.18_55)]" />
                  <span className="text-xs font-medium text-[oklch(0.70_0.18_55)]">{habit.streak}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming events */}
      <div className="px-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Próximos Eventos</h2>
          <button onClick={() => onNavigate("calendar")} className="text-xs text-primary font-medium">Calendário</button>
        </div>
        <div className="flex flex-col gap-2">
          {upcomingEvents.map((event) => (
            <div key={event.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
              <div className={cn("w-1 h-10 rounded-full flex-shrink-0", event.color)} />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{event.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{event.time} · {event.duration}</p>
              </div>
              <TrendingUp className="size-4 text-muted-foreground" />
            </div>
          ))}
        </div>
      </div>

      {/* Daily goals progress */}
      <div className="px-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Metas do Dia</h2>
          <button onClick={() => onNavigate("goals")} className="text-xs text-primary font-medium">Ver metas</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Tarefas", value: 2, total: 5, color: "text-[oklch(0.65_0.16_155)]", prog: 40 },
            { label: "Hábitos", value: todayHabits, total: habitItems.length, color: "text-[oklch(0.70_0.18_55)]", prog: habitProgress },
            { label: "Foco", value: 1.5, total: 3, color: "text-[oklch(0.62_0.18_230)]", prog: 50, unit: "h" },
            { label: "XP Hoje", value: 320, total: 500, color: "text-[oklch(0.78_0.18_85)]", prog: 64 },
          ].map((item) => (
            <div key={item.label} className="bg-card border border-border rounded-2xl p-4">
              <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
              <p className={cn("text-lg font-bold", item.color)}>
                {item.value}{item.unit || ""}<span className="text-xs text-muted-foreground font-normal">/{item.total}{item.unit || ""}</span>
              </p>
              <Progress value={item.prog} className="h-1 mt-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

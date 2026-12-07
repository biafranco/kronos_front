"use client"
import { useState, useEffect, useCallback } from "react"
import { Flame, Plus, Timer, Calendar, Bot, Star, Check, Target } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { useAuth } from "@/components/providers/auth-provider"
import { useActivityRefresh } from "@/hooks/use-activity-refresh"
import { useGamification } from "@/hooks/use-gamification"
import { tasksApi } from "@/lib/api/tasks"
import { habitsApi } from "@/lib/api/habits"
import { focusApi } from "@/lib/api/focus"
import type { FocusSession } from "@/lib/types/focus"
import { Button } from "@/components/ui/button"
import { Feedback } from "@/components/ui/feedback"
import { eventsApi } from "@/lib/api/events"
import { goalsApi } from "@/lib/api/goals"
import type { Task } from "@/lib/types/task"
import type { Habit } from "@/lib/types/habit"
type DashboardEvent = { id: string; title: string; startsAt: string; endsAt: string; allDay: boolean }
import type { Goal } from "@/lib/types/goal"
import { DashboardAISuggestions } from "./dashboard-ai-suggestions"
import { cn } from "@/lib/utils"

export function Dashboard({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const { user } = useAuth()
  const { data: game, loading: gameLoading, error: gameError, reload: reloadGame } = useGamification()
  const [focus, setFocus] = useState<FocusSession | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [events, setEvents] = useState<DashboardEvent[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activityRevision, setActivityRevision] = useState(0)
  const [now, setNow] = useState(Date.now)
  const timezone = user?.timezone ?? "America/Sao_Paulo"
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now))
  const today = ["year", "month", "day"].map(type => parts.find(p => p.type === type)?.value).join("-")
  const load = useCallback(async () => {
    const [t,h,e,g,currentFocus] = await Promise.all([tasksApi.list(), habitsApi.list(), eventsApi.upcoming(), goalsApi.list(), focusApi.active().catch(() => null)])
    setFocus(currentFocus)
    setTasks(t); setHabits(h); setEvents(e); setGoals(g); setNow(Date.now())
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
        .catch(error => setError(error instanceof Error ? error.message : "Erro ao carregar dados"))
        .finally(() => setLoading(false))
    }, 0)
    return () => clearTimeout(timer)
  }, [load])
  useActivityRefresh(useCallback(() => {
    void load().catch(() => setError("Não foi possível recarregar as atividades."))
  }, [load]))
  async function mutate(action: () => Promise<unknown>) {
    if (busy) return
    setBusy(true); setError(null)
    try {
      await action()
      setActivityRevision(previous => previous + 1)
      await load()
      await reloadGame()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Erro ao atualizar atividade")
    } finally {
      setBusy(false)
    }
  }
  const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 }
  const priorities = tasks.filter(t => t.status !== "COMPLETED" && t.status !== "CANCELLED").sort((a,b) => rank[a.priority]-rank[b.priority] || (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"))
  const todayHabits = habits.filter(h => h.stats.scheduledToday)
  const done = todayHabits.filter(h => h.stats.completedToday).length
  const upcoming = events.filter(e => new Date(e.endsAt).getTime() > now).sort((a,b) => a.startsAt.localeCompare(b.startsAt)).slice(0,3)
  const dateLabel = (value: string) => new Date(value).toLocaleString("pt-BR", { timeZone: timezone, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
  const section = "bg-card border border-border rounded-2xl p-4"
  return <div className="flex flex-col h-full overflow-y-auto scrollbar-hide px-5 pt-5 pb-6 gap-4">
    <header><p className="text-xs text-muted-foreground capitalize">{new Date(now).toLocaleDateString("pt-BR", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" })}</p><h1 className="text-xl font-bold">Olá, <span className="text-primary">{user?.name?.split(" ")[0] || ""}</span></h1></header>
    <section aria-label="Próximo passo" className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <h2 className="text-sm font-semibold">{focus ? "Continue de onde parou" : "Próxima atividade"}</h2>
      {focus ? <>
        <p className="mt-1 text-sm">{focus.task?.title ?? "Sessão de foco"} · {focus.status === "PAUSED" ? "Pausada" : "Em andamento"}</p>
        <Button className="mt-3 min-h-11" onClick={() => onNavigate("focus")}>Ir para a sessão</Button>
      </> : upcoming[0] ? <>
        <p className="mt-1 text-sm">{upcoming[0].title} · {upcoming[0].allDay ? "Dia inteiro" : dateLabel(upcoming[0].startsAt)}</p>
        <Button variant="outline" className="mt-3 min-h-11" onClick={() => onNavigate("calendar")}>Abrir agenda</Button>
      </> : priorities[0] ? <>
        <p className="mt-1 text-sm">{priorities[0].title}</p>
        <Button variant="outline" className="mt-3 min-h-11" onClick={() => onNavigate("tasks")}>Abrir tarefas</Button>
      </> : <p className="mt-1 text-sm text-muted-foreground">{loading ? "Carregando atividades…" : "Nenhuma atividade próxima."}</p>}
    </section>
    <div className="grid grid-cols-4 gap-2">{[{Icon:Plus,label:"Tarefa",screen:"tasks"},{Icon:Timer,label:"Foco",screen:"focus"},{Icon:Calendar,label:"Agenda",screen:"calendar"},{Icon:Bot,label:"IA",screen:"ai"}].map(({Icon,label,screen}) => <button key={screen} onClick={() => onNavigate(screen)} className="bg-card border border-border rounded-2xl p-3 flex flex-col items-center gap-2"><Icon className="size-5 text-primary"/><span className="text-xs">{label}</span></button>)}</div>
    {loading && <Feedback>Carregando atividades…</Feedback>}
    {error && <button className="text-xs text-red-400 text-left" onClick={() => void load().then(() => setError(null)).catch(e => setError(String(e)))}>{error} · Tentar novamente</button>}
    {!loading && <>
      <div className="flex justify-between"><h2 className="text-sm font-semibold">Tarefas prioritárias</h2><button className="text-xs text-primary" onClick={() => onNavigate("tasks")}>Ver todas</button></div>
      {!priorities.length && <p className="text-xs text-muted-foreground">Nenhuma tarefa pendente.</p>}
      {priorities.slice(0,3).map(t => <div key={t.id} className={cn(section,"flex items-center gap-3")}><button aria-label="Concluir tarefa" disabled={busy} className="size-5 rounded-full border-2 border-muted-foreground shrink-0" onClick={() => void mutate(() => tasksApi.complete(t.id,true))}/><div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{t.title}</p><p className="text-xs text-muted-foreground">{t.category?.name ?? "Sem categoria"}{t.dueAt ? ` · ${dateLabel(t.dueAt)}` : ""}</p></div><span className="text-xs text-primary">{{HIGH:"Alta",MEDIUM:"Média",LOW:"Baixa"}[t.priority]}</span></div>)}
      <div className="flex justify-between"><h2 className="text-sm font-semibold">Hábitos de hoje</h2><button className="text-xs text-primary" onClick={() => onNavigate("habits")}>Ver todos</button></div>
      <div className={section}><p className="text-xs mb-2">{done}/{todayHabits.length} concluídos</p><Progress aria-label="Progresso dos hábitos de hoje" value={todayHabits.length ? done/todayHabits.length*100 : 0} className="h-2 mb-3"/>{!todayHabits.length && <p className="text-xs text-muted-foreground">Nenhum hábito programado.</p>}<div className="grid grid-cols-4 gap-2">{todayHabits.map(h => <button key={h.id} disabled={busy} onClick={() => void mutate(() => habitsApi.log(h.id,today,h.stats.completedToday ? 0 : h.targetAmount))} className="flex flex-col items-center gap-1"><span className={cn("size-12 rounded-xl flex items-center justify-center text-xl",h.stats.completedToday ? "bg-green-500/20" : "bg-muted")}>{h.icon || <Target className="size-5" aria-hidden="true" />}{h.stats.completedToday && <Check className="size-3 text-green-400"/>}</span><span className="text-xs text-center break-words">{h.name}</span></button>)}</div></div>
      <div className="flex justify-between"><h2 className="text-sm font-semibold">Próximos eventos</h2><button className="text-xs text-primary" onClick={() => onNavigate("calendar")}>Calendário</button></div>
      {!upcoming.length && <p className="text-xs text-muted-foreground">Nenhum evento próximo.</p>}
      {upcoming.map(e => <div key={e.id} className={section}><p className="text-sm font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{e.allDay ? new Date(e.startsAt).toLocaleDateString("pt-BR",{timeZone:timezone}) + " · Dia inteiro" : dateLabel(e.startsAt)}</p></div>)}
      <div className="flex justify-between"><h2 className="text-sm font-semibold">Metas em andamento</h2><button className="text-xs text-primary" onClick={() => onNavigate("goals")}>Ver metas</button></div>
      {!goals.some(g=>!g.completedAt) && <p className="text-xs text-muted-foreground">Nenhuma meta ativa.</p>}
      {goals.filter(g=>!g.completedAt).slice(0,3).map(g=><div key={g.id} className={section}><p className="text-sm">{g.title}</p><Progress aria-label="Progresso da meta" value={g.progress} className="h-2 my-2"/><p className="text-xs text-muted-foreground">{g.progress}% concluído</p></div>)}
    </>}
    {gameLoading && !game && <p className="text-xs text-muted-foreground">Carregando XP...</p>}
    {gameError && <button className="text-xs text-red-400 text-left" onClick={() => void reloadGame()}>{gameError} · Tentar novamente</button>}
    {game && <div className={section}><div className="flex items-center gap-2"><Star className="size-5 text-yellow-400"/><div className="flex-1"><p className="text-xs text-muted-foreground">Nível {game.level}</p><p className="text-sm font-semibold">{game.title}</p></div><span className="text-xs font-bold text-yellow-400">{game.totalXp} XP</span></div><Progress aria-label="Progresso do nível" value={game.progress} className="h-2 my-2"/><div className="flex justify-between text-xs text-muted-foreground"><span>{game.currentXp}/{game.requiredXp} XP</span><span className="flex gap-1 items-center"><Flame className="size-3 text-orange-400"/>{game.streak.currentStreak} dias</span></div></div>}
    <button onClick={() => onNavigate("ai")} className="bg-primary/10 border border-primary/20 rounded-2xl p-4 text-left flex gap-3"><Bot className="size-5 text-primary shrink-0"/><div><p className="text-xs font-semibold text-primary">Assistente Kronos</p><p className="text-sm">Acesse o assistente para organizar sua rotina.</p></div></button>
    {user?.preferences?.aiEnabled && <DashboardAISuggestions timezone={timezone} activityRevision={activityRevision} />}
    {game && <div className={section}><p className="text-xs text-primary font-semibold">Desafio diário · +{game.dailyChallenge.xp} XP</p><p className="text-sm font-semibold">{game.dailyChallenge.title}</p><p className="text-xs text-muted-foreground">{game.dailyChallenge.description}</p><Progress aria-label="Progresso do desafio diário" value={100*game.dailyChallenge.progress/game.dailyChallenge.threshold} className="h-2 my-2"/><p className="text-xs">{game.dailyChallenge.completed ? "Concluído" : `${game.dailyChallenge.progress}/${game.dailyChallenge.threshold}`}</p></div>}
  </div>
}

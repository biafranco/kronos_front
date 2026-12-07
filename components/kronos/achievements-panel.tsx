"use client"
import { useGamification } from "@/hooks/use-gamification"
import { Progress } from "@/components/ui/progress"
import { Award, Flame, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export function AchievementsPanel() {
  const { data, loading, error, reload } = useGamification()
  if (error) return <div className="p-5 text-sm">{error}<button className="block text-primary mt-2" onClick={() => void reload()}>Tentar novamente</button></div>
  if (loading || !data) return <p className="p-5 text-sm text-muted-foreground">Carregando conquistas...</p>
  const challenge = data.dailyChallenge
  return <div className="px-5 pb-6 space-y-4">
    <div className="bg-card border border-border rounded-2xl p-4">
      <Award className="size-8 text-yellow-400 mb-2" />
      <p className="text-lg font-bold">{data.title}</p>
      <p className="text-sm">Nível {data.level} · {data.totalXp} XP</p>
      <Progress aria-label="XP para o próximo nível" value={data.progress} className="h-2 my-2" />
      <p className="text-xs text-muted-foreground">{data.currentXp}/{data.requiredXp} XP para o próximo nível</p>
      <p className="flex items-center gap-1 text-sm mt-3"><Flame className="size-4 text-orange-400" /> {data.streak.currentStreak} dias · Recorde: {data.streak.bestStreak}</p>
    </div>
    <div className="bg-card border border-border rounded-2xl p-4">
      <p className="text-xs text-primary font-semibold">Desafio diário · +{challenge.xp} XP</p>
      <p className="font-semibold mt-1">{challenge.title}</p>
      <p className="text-xs text-muted-foreground">{challenge.description}</p>
      <Progress aria-label="Progresso do desafio diário" value={100 * challenge.progress / challenge.threshold} className="h-2 my-2" />
      <p className="text-xs">{challenge.completed ? "Concluído" : `${challenge.progress}/${challenge.threshold}`}</p>
    </div>
    <h2 className="font-semibold text-sm">Conquistas ({data.unlockedAchievements}/{data.totalAchievements})</h2>
    <div className="grid grid-cols-2 gap-2">
      {data.achievements.map(a => <div key={a.id} className={cn("bg-card border border-border rounded-2xl p-3", !a.unlocked && "opacity-60")}>
        <span className="text-2xl">{a.icon ?? "🏆"}</span>
        <p className="text-sm font-semibold">{a.title}</p>
        <p className="text-xs text-muted-foreground">{a.description}</p>
        <Progress aria-label={`Progresso de ${a.title}`} value={a.unlocked ? 100 : 100*a.progress/a.threshold} className="h-1.5 my-2" />
        <p className="text-xs flex items-center gap-1">{a.unlocked ? <><Check className="size-3 text-green-400" /> Desbloqueada</> : `${a.progress}/${a.threshold}`} · {a.xp} XP</p>
      </div>)}
    </div>
    <h2 className="font-semibold text-sm">Histórico recente de XP</h2>
    {!data.recentExperience.length && <p className="text-xs text-muted-foreground">Nenhuma recompensa registrada.</p>}
    {data.recentExperience.map(log => <div key={log.id} className="bg-card border border-border rounded-xl p-3 flex justify-between gap-2 text-xs"><div><p>{({TASK_COMPLETED:"Tarefa concluída",SUBTASK_COMPLETED:"Subtarefa concluída",HABIT_COMPLETED:"Hábito cumprido",GOAL_COMPLETED:"Meta concluída",MILESTONE_COMPLETED:"Etapa concluída",FOCUS_COMPLETED:"Sessão de foco",ACHIEVEMENT_UNLOCKED:"Conquista desbloqueada",DAILY_CHALLENGE_COMPLETED:"Desafio concluído"} as Record<string,string>)[log.reason] ?? log.reason}</p><p className="text-muted-foreground">{new Date(log.occurredAt).toLocaleDateString("pt-BR")}</p></div><span className="text-primary font-bold">+{log.points} XP</span></div>)}
  </div>
}

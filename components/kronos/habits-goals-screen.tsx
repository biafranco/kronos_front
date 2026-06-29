"use client"

import { useState } from "react"
import { Plus, Flame, Trophy, Star, TrendingUp, Target, Check, Award } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

const habits = [
  { id: 1, name: "Beber água", emoji: "💧", streak: 12, best: 21, done: true, history: [true, true, false, true, true, true, true], category: "Saúde" },
  { id: 2, name: "Meditação", emoji: "🧘", streak: 7, best: 14, done: true, history: [true, false, true, true, true, true, true], category: "Bem-estar" },
  { id: 3, name: "Exercícios", emoji: "🏃", streak: 4, best: 10, done: false, history: [true, true, false, false, true, true, false], category: "Saúde" },
  { id: 4, name: "Leitura", emoji: "📖", streak: 9, best: 30, done: false, history: [true, true, true, false, true, true, false], category: "Estudo" },
  { id: 5, name: "Sem redes sociais", emoji: "📵", streak: 3, best: 7, done: true, history: [false, false, true, true, true, false, true], category: "Foco" },
]

const weekLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]

const goals = [
  { id: 1, title: "Concluir o TCC", category: "Estudo", progress: 62, deadline: "30 Jul", subtasks: 8, done: 5, color: "text-[oklch(0.65_0.22_255)]", bg: "bg-[oklch(0.65_0.22_255/15%)]", bar: "bg-[oklch(0.65_0.22_255)]" },
  { id: 2, title: "Correr 5km sem parar", category: "Saúde", progress: 40, deadline: "31 Jul", subtasks: 5, done: 2, color: "text-[oklch(0.70_0.18_55)]", bg: "bg-[oklch(0.70_0.18_55/15%)]", bar: "bg-[oklch(0.70_0.18_55)]" },
  { id: 3, title: "Aprender React Native", category: "Trabalho", progress: 78, deadline: "15 Jul", subtasks: 9, done: 7, color: "text-[oklch(0.65_0.20_300)]", bg: "bg-[oklch(0.65_0.20_300/15%)]", bar: "bg-[oklch(0.65_0.20_300)]" },
]

const achievements = [
  { id: 1, title: "Primeira Tarefa", desc: "Complete sua primeira tarefa", icon: "🎯", earned: true, xp: 50 },
  { id: 2, title: "Sequência de 3 dias", desc: "3 dias seguidos de hábitos", icon: "🔥", earned: true, xp: 100 },
  { id: 3, title: "Sequência de 7 dias", desc: "7 dias seguidos de hábitos", icon: "⚡", earned: true, xp: 250 },
  { id: 4, title: "Mestre do Foco", desc: "10 sessões de Modo Foco", icon: "🧠", earned: false, xp: 300 },
  { id: 5, title: "Construtor de Hábitos", desc: "5 hábitos simultâneos", icon: "🏗️", earned: false, xp: 200 },
  { id: 6, title: "Sequência de 30 dias", desc: "30 dias de consistência", icon: "🏆", earned: false, xp: 500 },
  { id: 7, title: "Campeão de Produtividade", desc: "100 tarefas concluídas", icon: "👑", earned: false, xp: 1000 },
  { id: 8, title: "Realizador de Metas", desc: "Conclua 3 metas grandes", icon: "⭐", earned: false, xp: 750 },
]

const tabs = ["Hábitos", "Metas", "Conquistas"] as const
type Tab = typeof tabs[number]

export function HabitsGoalsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>("Hábitos")
  const [habitsDone, setHabitsDone] = useState<number[]>(habits.filter((h) => h.done).map((h) => h.id))

  function toggleHabit(id: number) {
    setHabitsDone((prev) => prev.includes(id) ? prev.filter((h) => h !== id) : [...prev, id])
  }

  const consistency = Math.round((habitsDone.length / habits.length) * 100)

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {activeTab === "Conquistas" ? "Conquistas" : activeTab}
            </h1>
            <p className="text-xs text-muted-foreground">
              {activeTab === "Hábitos" ? `${habitsDone.length} de ${habits.length} completados hoje` :
               activeTab === "Metas" ? `${goals.length} metas ativas` : "Seu histórico de conquistas"}
            </p>
          </div>
          {activeTab !== "Conquistas" && (
            <button className="size-9 rounded-xl bg-primary flex items-center justify-center">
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
                "flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all",
                activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* HÁBITOS */}
      {activeTab === "Hábitos" && (
        <>
          {/* Summary card */}
          <div className="px-5 mb-4">
            <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1.5">Consistência semanal</p>
                <Progress value={consistency} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">{consistency}% esta semana</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center">
                    <Flame className="size-4 text-[oklch(0.70_0.18_55)]" />
                    <span className="text-xl font-bold text-foreground">12</span>
                  </div>
                  <p className="text-xs text-muted-foreground">streak</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center">
                    <Trophy className="size-4 text-[oklch(0.78_0.18_85)]" />
                    <span className="text-xl font-bold text-foreground">30</span>
                  </div>
                  <p className="text-xs text-muted-foreground">recorde</p>
                </div>
              </div>
            </div>
          </div>

          {/* Habit cards */}
          <div className="px-5 flex flex-col gap-3 mb-6">
            {habits.map((habit) => {
              const done = habitsDone.includes(habit.id)
              return (
                <div key={habit.id} className="bg-card border border-border rounded-2xl p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <button
                      onClick={() => toggleHabit(habit.id)}
                      className={cn(
                        "size-12 rounded-2xl text-2xl flex items-center justify-center transition-all",
                        done
                          ? "bg-[oklch(0.65_0.16_155/20%)] border border-[oklch(0.65_0.16_155/40%)]"
                          : "bg-muted border border-border"
                      )}
                    >
                      {habit.emoji}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{habit.name}</p>
                        {done && (
                          <div className="size-4 rounded-full bg-[oklch(0.65_0.16_155)] flex items-center justify-center">
                            <Check className="size-2.5 text-white" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{habit.category}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="flex items-center gap-1 justify-end">
                        <Flame className="size-3.5 text-[oklch(0.70_0.18_55)]" />
                        <span className="text-sm font-bold text-[oklch(0.70_0.18_55)]">{habit.streak}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">recorde: {habit.best}</p>
                    </div>
                  </div>

                  {/* Weekly history */}
                  <div className="flex gap-1.5">
                    {habit.history.map((completed, i) => (
                      <div key={i} className="flex flex-col items-center gap-1 flex-1">
                        <div
                          className={cn(
                            "size-5 rounded-md",
                            completed ? "bg-[oklch(0.65_0.16_155)]" : "bg-muted"
                          )}
                        />
                        <span className="text-xs text-muted-foreground">{weekLabels[i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* METAS */}
      {activeTab === "Metas" && (
        <div className="px-5 flex flex-col gap-3 mb-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-2">
            {[
              { label: "Ativas", value: 3, icon: Target, color: "text-primary" },
              { label: "Concluídas", value: 2, icon: Check, color: "text-[oklch(0.65_0.16_155)]" },
              { label: "Esta semana", value: "+8%", icon: TrendingUp, color: "text-[oklch(0.78_0.18_85)]" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-card border border-border rounded-2xl p-3 text-center">
                <Icon className={cn("size-4 mx-auto mb-1", color)} />
                <p className="text-lg font-bold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          {goals.map((goal) => (
            <div key={goal.id} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{goal.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className={cn("text-xs rounded-full border-none px-2", goal.bg, goal.color)}>
                      {goal.category}
                    </Badge>
                    <span className="text-xs text-muted-foreground">até {goal.deadline}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <p className={cn("text-2xl font-bold", goal.color)}>{goal.progress}%</p>
                  <p className="text-xs text-muted-foreground">{goal.done}/{goal.subtasks} passos</p>
                </div>
              </div>
              <Progress value={goal.progress} className="h-2 mb-2" />
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: goal.subtasks }, (_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "size-2 rounded-full",
                        i < goal.done ? goal.bar : "bg-muted"
                      )}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="size-3 text-[oklch(0.78_0.18_85)]" />
                  <span className="text-xs text-[oklch(0.78_0.18_85)] font-medium">+3% esta semana</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONQUISTAS */}
      {activeTab === "Conquistas" && (
        <>
          {/* XP card */}
          <div className="px-5 mb-4">
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="size-10 rounded-2xl bg-[oklch(0.78_0.18_85/20%)] flex items-center justify-center">
                    <Star className="size-5 text-[oklch(0.78_0.18_85)]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">Guardião do Tempo</p>
                    <p className="text-xs text-muted-foreground">Nível 12</p>
                  </div>
                </div>
                <Badge className="bg-[oklch(0.78_0.18_85/20%)] text-[oklch(0.78_0.18_85)] border-none px-3 py-1 rounded-full font-bold">
                  1.840 XP
                </Badge>
              </div>
              <Progress value={72} className="h-2 mb-1" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Nível 12</span>
                <span className="text-xs text-muted-foreground">660 XP para o nível 13</span>
              </div>
            </div>
          </div>

          {/* Daily challenge */}
          <div className="px-5 mb-4">
            <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-primary uppercase tracking-wide">Desafio do Dia</p>
                <Badge className="bg-[oklch(0.78_0.18_85/20%)] text-[oklch(0.78_0.18_85)] border-none rounded-full text-xs px-2">+150 XP</Badge>
              </div>
              <p className="text-sm font-medium text-foreground">Complete 3 tarefas de alta prioridade</p>
              <div className="mt-3 flex items-center gap-2">
                <Progress value={33} className="h-1.5 flex-1" />
                <span className="text-xs text-muted-foreground">1/3</span>
              </div>
            </div>
          </div>

          {/* Achievement grid */}
          <div className="px-5 mb-2">
            <p className="text-sm font-semibold text-foreground mb-3">
              Conquistas — {achievements.filter((a) => a.earned).length}/{achievements.length}
            </p>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={cn(
                    "bg-card border rounded-2xl p-4 flex flex-col gap-2",
                    ach.earned ? "border-[oklch(0.78_0.18_85/30%)]" : "border-border opacity-50"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-2xl">{ach.icon}</span>
                    {ach.earned && (
                      <div className="size-5 rounded-full bg-[oklch(0.78_0.18_85/20%)] flex items-center justify-center">
                        <Check className="size-3 text-[oklch(0.78_0.18_85)]" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground leading-tight">{ach.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{ach.desc}</p>
                  </div>
                  <div className="flex items-center gap-1 mt-auto">
                    <Award className="size-3 text-[oklch(0.78_0.18_85)]" />
                    <span className="text-xs font-semibold text-[oklch(0.78_0.18_85)]">+{ach.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

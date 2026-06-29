"use client"

import { useState } from "react"
import { Plus, Search, Filter, ChevronDown, Clock, Bot, Check, Trash2, ChevronRight, Sparkles } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

type Task = {
  id: number
  title: string
  category: string
  priority: "alta" | "média" | "baixa"
  deadline: string
  time?: string
  done: boolean
  subtasks?: { id: number; title: string; done: boolean }[]
  categoryColor: string
}

const initialTasks: Task[] = [
  {
    id: 1,
    title: "Revisar introdução da monografia",
    category: "Estudo",
    priority: "alta",
    deadline: "Hoje",
    time: "14:00",
    done: false,
    categoryColor: "bg-[oklch(0.65_0.22_255)]",
    subtasks: [
      { id: 11, title: "Ler revisão anterior", done: true },
      { id: 12, title: "Atualizar referências", done: false },
      { id: 13, title: "Ajustar metodologia", done: false },
    ],
  },
  {
    id: 2,
    title: "Reunião de alinhamento do projeto",
    category: "Trabalho",
    priority: "alta",
    deadline: "Hoje",
    time: "15:30",
    done: false,
    categoryColor: "bg-[oklch(0.70_0.18_55)]",
  },
  {
    id: 3,
    title: "Enviar relatório semanal",
    category: "Trabalho",
    priority: "média",
    deadline: "Hoje",
    time: "18:00",
    done: true,
    categoryColor: "bg-[oklch(0.65_0.16_155)]",
  },
  {
    id: 4,
    title: "Criar poster do TCC",
    category: "Estudo",
    priority: "alta",
    deadline: "Amanhã",
    done: false,
    categoryColor: "bg-[oklch(0.65_0.22_255)]",
    subtasks: [
      { id: 41, title: "Definir título", done: true },
      { id: 42, title: "Escrever contexto", done: false },
      { id: 43, title: "Inserir imagens", done: false },
      { id: 44, title: "Revisão final", done: false },
    ],
  },
  {
    id: 5,
    title: "Comprar material de apresentação",
    category: "Pessoal",
    priority: "baixa",
    deadline: "Sáb, 22 Jun",
    done: false,
    categoryColor: "bg-[oklch(0.65_0.20_300)]",
  },
]

const filters = ["Todas", "Hoje", "Alta", "Estudo", "Trabalho", "Pessoal"]

export function TasksScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [tasks, setTasks] = useState(initialTasks)
  const [activeFilter, setActiveFilter] = useState("Todas")
  const [expandedTask, setExpandedTask] = useState<number | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState("")

  const filtered = tasks.filter((t) => {
    if (activeFilter === "Todas") return true
    if (activeFilter === "Hoje") return t.deadline === "Hoje"
    if (activeFilter === "Alta") return t.priority === "alta"
    return t.category === activeFilter
  })

  const done = tasks.filter((t) => t.done).length
  const total = tasks.length

  function toggleTask(id: number) {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }

  function toggleSubtask(taskId: number, subId: number) {
    setTasks((ts) =>
      ts.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks?.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) }
          : t
      )
    )
  }

  const priorityColor = {
    alta: "bg-[oklch(0.62_0.22_25/15%)] text-[oklch(0.62_0.22_25)]",
    média: "bg-[oklch(0.78_0.18_85/15%)] text-[oklch(0.78_0.18_85)]",
    baixa: "bg-[oklch(0.65_0.16_155/15%)] text-[oklch(0.65_0.16_155)]",
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tarefas</h1>
          <p className="text-xs text-muted-foreground">{done} de {total} concluídas</p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          size="sm"
          className="h-9 rounded-xl gap-1.5 text-xs font-semibold"
        >
          <Plus className="size-3.5" />
          Nova tarefa
        </Button>
      </div>

      {/* Progress */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-muted-foreground">Progresso de hoje</span>
              <span className="text-xs font-semibold text-foreground">{Math.round((done / total) * 100)}%</span>
            </div>
            <Progress value={(done / total) * 100} className="h-2" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary">{done}</p>
            <p className="text-xs text-muted-foreground">/{total}</p>
          </div>
        </div>
      </div>

      {/* Search & filter */}
      <div className="px-5 mb-3 flex gap-2">
        <div className="flex-1 flex items-center gap-2 bg-card border border-border rounded-xl px-3 h-9">
          <Search className="size-3.5 text-muted-foreground flex-shrink-0" />
          <input
            placeholder="Buscar tarefa..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
        <button className="size-9 rounded-xl bg-card border border-border flex items-center justify-center">
          <Filter className="size-3.5 text-muted-foreground" />
        </button>
      </div>

      {/* Filter chips */}
      <div className="px-5 mb-4 flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
              activeFilter === f
                ? "bg-primary text-primary-foreground"
                : "bg-card border border-border text-muted-foreground"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="px-5 flex flex-col gap-2 mb-6">
        {filtered.map((task) => {
          const subDone = task.subtasks?.filter((s) => s.done).length ?? 0
          const subTotal = task.subtasks?.length ?? 0
          const isExpanded = expandedTask === task.id

          return (
            <div key={task.id} className={cn("bg-card border border-border rounded-2xl overflow-hidden", task.done && "opacity-60")}>
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={cn(
                      "size-5 rounded-full border-2 flex-shrink-0 mt-0.5 transition-all flex items-center justify-center",
                      task.done
                        ? "bg-[oklch(0.65_0.16_155)] border-[oklch(0.65_0.16_155)]"
                        : "border-border"
                    )}
                  >
                    {task.done && <Check className="size-3 text-white" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm font-medium", task.done ? "line-through text-muted-foreground" : "text-foreground")}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <div className="flex items-center gap-1">
                        <div className={cn("size-1.5 rounded-full", task.categoryColor)} />
                        <span className="text-xs text-muted-foreground">{task.category}</span>
                      </div>
                      {task.time && (
                        <>
                          <span className="text-xs text-muted-foreground">·</span>
                          <div className="flex items-center gap-1">
                            <Clock className="size-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">{task.time}</span>
                          </div>
                        </>
                      )}
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs text-muted-foreground">{task.deadline}</span>
                    </div>
                    {subTotal > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <Progress value={(subDone / subTotal) * 100} className="h-1 flex-1" />
                        <span className="text-xs text-muted-foreground">{subDone}/{subTotal}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge className={cn("text-xs rounded-full border-none px-2", priorityColor[task.priority])}>
                      {task.priority}
                    </Badge>
                    {subTotal > 0 && (
                      <button
                        onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                        className="size-6 rounded-lg bg-muted flex items-center justify-center"
                      >
                        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Subtasks expanded */}
                {isExpanded && task.subtasks && (
                  <div className="mt-3 ml-8 flex flex-col gap-2 border-t border-border pt-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Subtarefas</p>
                      <div className="flex items-center gap-1">
                        <Bot className="size-3 text-primary" />
                        <span className="text-xs text-primary font-medium">Gerado por IA</span>
                      </div>
                    </div>
                    {task.subtasks.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => toggleSubtask(task.id, sub.id)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <div
                          className={cn(
                            "size-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all",
                            sub.done
                              ? "bg-[oklch(0.65_0.16_155)] border-[oklch(0.65_0.16_155)]"
                              : "border-border"
                          )}
                        >
                          {sub.done && <Check className="size-2.5 text-white" />}
                        </div>
                        <span className={cn("text-sm", sub.done ? "line-through text-muted-foreground" : "text-foreground")}>
                          {sub.title}
                        </span>
                      </button>
                    ))}
                    <button
                      onClick={() => onNavigate("focus")}
                      className="mt-1 flex items-center gap-2 text-primary"
                    >
                      <ChevronRight className="size-3" />
                      <span className="text-xs font-medium">Entrar no Modo Foco</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add task modal overlay */}
      {showAddModal && (
        <div
          className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end"
          onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
        >
          <div className="w-full bg-card border-t border-border rounded-t-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Nova Tarefa</h3>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground">
                <Trash2 className="size-4" />
              </button>
            </div>
            <input
              autoFocus
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="O que você precisa fazer?"
              className="bg-muted rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-border"
            />
            <div className="flex items-center gap-2">
              {["Hoje", "Amanhã", "Esta semana"].map((d) => (
                <button key={d} className="px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground">{d}</button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-xl px-3 py-2">
              <Sparkles className="size-3.5 text-primary" />
              <span className="text-xs text-primary">IA vai sugerir subtarefas automaticamente</span>
            </div>
            <Button
              className="w-full h-11 rounded-xl font-semibold"
              disabled={!newTaskTitle.trim()}
              onClick={() => {
                setTasks((ts) => [
                  {
                    id: Date.now(),
                    title: newTaskTitle,
                    category: "Pessoal",
                    priority: "média",
                    deadline: "Hoje",
                    done: false,
                    categoryColor: "bg-[oklch(0.65_0.20_300)]",
                  },
                  ...ts,
                ])
                setNewTaskTitle("")
                setShowAddModal(false)
              }}
            >
              Criar tarefa
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

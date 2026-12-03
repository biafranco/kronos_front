"use client"

import { useState } from "react"
import {
  Plus, Search, ChevronDown, Clock, Check,
  Trash2, ChevronRight, Pencil, X, Bot,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { useTasks } from "@/hooks/use-tasks"
import type { Task, Priority } from "@/lib/types/task"

const priorityLabel = {
  HIGH: "alta",
  MEDIUM: "média",
  LOW: "baixa",
}

const priorityColor = {
  HIGH: "bg-red-500/15 text-red-400",
  MEDIUM: "bg-yellow-500/15 text-yellow-400",
  LOW: "bg-green-500/15 text-green-400",
}

const inputClass =
  "w-full bg-muted rounded-xl px-3 py-2.5 text-sm border border-border outline-none"

function formatDeadline(value: string | null) {
  if (!value) return "Sem prazo"

  const date = new Date(value)
  const today = new Date()
  const tomorrow = new Date()

  tomorrow.setDate(today.getDate() + 1)

  if (date.toDateString() === today.toDateString()) {
    return "Hoje"
  }

  if (date.toDateString() === tomorrow.toDateString()) {
    return "Amanhã"
  }

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  })
}

function toLocalDateTime(value: string | null) {
  if (!value) return ""

  const date = new Date(value)

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16)
}

export function TasksScreen({
  onNavigate,
}: {
        onNavigate: (s: string, taskId?: string) => void
}) {
  const {
    tasks,
    categories,
    loading,
    error,
    reload,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useTasks()

  const [activeFilter, setActiveFilter] = useState("Todas")
  const [search, setSearch] = useState("")
  const [expandedTask, setExpandedTask] = useState<string | null>(null)

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState<Priority>("MEDIUM")
  const [categoryId, setCategoryId] = useState("")
  const [dueAt, setDueAt] = useState("")
  const [estimatedMinutes, setEstimatedMinutes] = useState("")
  const [subtaskTitle, setSubtaskTitle] = useState("")

  const [busy, setBusy] = useState(false)

  const filters = [
    { id: "Todas", name: "Todas" },
    { id: "Hoje", name: "Hoje" },
    { id: "Alta", name: "Alta" },
    { id: "Pendentes", name: "Pendentes" },
    { id: "Concluídas", name: "Concluídas" },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
    })),
  ]

  const filtered = tasks.filter((task) => {
    const query = search.trim().toLowerCase()

    const matchesSearch =
      task.title.toLowerCase().includes(query) ||
      (task.description ?? "").toLowerCase().includes(query) ||
      (task.category?.name ?? "").toLowerCase().includes(query)

    if (!matchesSearch) return false

    switch (activeFilter) {
      case "Todas":
        return true
      case "Hoje":
        return formatDeadline(task.dueAt) === "Hoje"
      case "Alta":
        return task.priority === "HIGH"
      case "Pendentes":
        return (
          task.status === "PENDING" ||
          task.status === "IN_PROGRESS"
        )
      case "Concluídas":
        return task.status === "COMPLETED"
      default:
        return task.categoryId === activeFilter
    }
  })

  const done = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length

  const total = tasks.length
  const progress = total ? (done / total) * 100 : 0

  async function runAction(action: () => Promise<unknown>) {
    if (busy) return

    setBusy(true)

    try {
      await action()
    } catch (err) {
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  function openModal(task?: Task) {
    setEditingTask(task ?? null)
    setTitle(task?.title ?? "")
    setDescription(task?.description ?? "")
    setPriority(task?.priority ?? "MEDIUM")
    setCategoryId(task?.categoryId ?? "")
    setDueAt(toLocalDateTime(task?.dueAt ?? null))
    setEstimatedMinutes(
      task?.estimatedMinutes?.toString() ?? ""
    )
    setShowAddModal(true)
  }

  function saveTask() {
    if (!title.trim()) return

    void runAction(async () => {
      const data = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        categoryId: categoryId || null,
        dueAt: dueAt ? new Date(dueAt).toISOString() : null,
        estimatedMinutes: estimatedMinutes
          ? Number(estimatedMinutes)
          : null,
      }

      if (editingTask) {
        await updateTask(editingTask.id, data)
      } else {
        await createTask(data)
      }

      setShowAddModal(false)
    })
  }

  function addSubtask(taskId: string) {
    if (!subtaskTitle.trim()) return

    void runAction(async () => {
      await createSubtask(taskId, subtaskTitle.trim())
      setSubtaskTitle("")
    })
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">

      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Tarefas
          </h1>
          <p className="text-xs text-muted-foreground">
            {done} de {total} concluídas
          </p>
        </div>

        <Button
          onClick={() => openModal()}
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
              <span className="text-xs text-muted-foreground">
                Progresso geral
              </span>
              <span className="text-xs font-semibold">
                {Math.round(progress)}%
              </span>
            </div>

            <Progress value={progress} className="h-2" />
          </div>

          <div className="text-right">
            <p className="text-2xl font-bold text-primary">
              {done}
            </p>
            <p className="text-xs text-muted-foreground">
              /{total}
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-5 mb-3">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 h-9">
          <Search className="size-3.5 text-muted-foreground" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar tarefa..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-5 mb-4 flex gap-2 overflow-x-auto scrollbar-hide pb-1 shrink-0">
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => setActiveFilter(filter.id)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap",
              activeFilter === filter.id
                ? "bg-primary text-primary-foreground"
                : "bg-card border border-border text-muted-foreground"
            )}
          >
            {filter.name}
          </button>
        ))}
      </div>

      {/* Feedback */}
      {error && (
        <div className="mx-5 mb-4 p-3 rounded-xl bg-red-500/10 text-red-400 text-xs">
          <p>{error}</p>

          <button
            onClick={() => void reload()}
            className="underline mt-2"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {loading && (
        <p className="text-center text-sm text-muted-foreground py-8">
          Carregando tarefas...
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="px-5 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma tarefa encontrada.
          </p>

          <Button
            variant="outline"
            className="mt-4 rounded-xl"
            onClick={() => openModal()}
          >
            Criar tarefa
          </Button>
        </div>
      )}

      {/* Tasks */}
      <div className="px-5 flex flex-col gap-2 mb-6">
        {filtered.map((task) => {
          const completed = task.status === "COMPLETED"

          const subDone = task.subtasks.filter(
            (sub) => sub.completedAt
          ).length

          const subTotal = task.subtasks.length
          const isExpanded = expandedTask === task.id

          return (
            <div
              key={task.id}
              className={cn(
                "bg-card border border-border rounded-2xl overflow-hidden",
                completed && "opacity-60"
              )}
            >
              <div className="p-4">
                <div className="flex items-start gap-3">

                  <button
                    disabled={busy}
                    onClick={() =>
                      void runAction(() => toggleTask(task))
                    }
                    className={cn(
                      "size-5 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center",
                      completed
                        ? "bg-green-500 border-green-500"
                        : "border-border"
                    )}
                  >
                    {completed && (
                      <Check className="size-3 text-white" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium break-words",
                        completed && "line-through text-muted-foreground"
                      )}
                    >
                      {task.title}
                    </p>

                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <div className="flex items-center gap-1">
                        <div
                          className="size-1.5 rounded-full"
                          style={{
                            backgroundColor:
                              task.category?.color ?? "#94A3B8",
                          }}
                        />

                        <span className="text-xs text-muted-foreground">
                          {task.category?.name ?? "Sem categoria"}
                        </span>
                      </div>

                      <span className="text-xs text-muted-foreground">
                        · {formatDeadline(task.dueAt)}
                      </span>

                      {task.dueAt && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(task.dueAt).toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </span>
                      )}
                    </div>

                    {task.estimatedMinutes && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <Clock className="size-3" />
                        {task.estimatedMinutes} min
                      </div>
                    )}

                    {subTotal > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <Progress
                          value={(subDone / subTotal) * 100}
                          className="h-1 flex-1"
                        />

                        <span className="text-xs text-muted-foreground">
                          {subDone}/{subTotal}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Badge
                      className={cn(
                        "text-xs rounded-full border-none px-2",
                        priorityColor[task.priority]
                      )}
                    >
                      {priorityLabel[task.priority]}
                    </Badge>

                    <button
                      onClick={() => {
                        setExpandedTask(
                          isExpanded ? null : task.id
                        )
                        setSubtaskTitle("")
                      }}
                      className="size-6 rounded-lg bg-muted flex items-center justify-center"
                    >
                      <ChevronDown
                        className={cn(
                          "size-3.5 transition-transform",
                          isExpanded && "rotate-180"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* Expanded task */}
                {isExpanded && (
                  <div className="mt-3 ml-8 flex flex-col gap-3 border-t border-border pt-3">

                    {task.description && (
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">
                        Subtarefas
                      </p>

                      <div className="flex gap-3">
                        <button
                          disabled={busy}
                          onClick={() => openModal(task)}
                          aria-label="Editar tarefa"
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                        </button>

                        <button
                          disabled={busy}
                          aria-label="Excluir tarefa"
                          onClick={() => {
                            if (window.confirm("Excluir esta tarefa?")) {
                              void runAction(() => deleteTask(task.id))
                            }
                          }}
                        >
                          <Trash2 className="size-3.5 text-red-400" />
                        </button>
                      </div>
                    </div>

                    {task.subtasks.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center gap-2"
                      >
                        <button
                          disabled={busy}
                          onClick={() =>
                            void runAction(() =>
                              toggleSubtask(task.id, sub.id)
                            )
                          }
                          className={cn(
                            "size-4 rounded-full border-2 shrink-0 flex items-center justify-center",
                            sub.completedAt
                              ? "bg-green-500 border-green-500"
                              : "border-border"
                          )}
                        >
                          {sub.completedAt && (
                            <Check className="size-2.5 text-white" />
                          )}
                        </button>

                        <span
                          className={cn(
                            "text-sm flex-1 break-words",
                            sub.completedAt &&
                              "line-through text-muted-foreground"
                          )}
                        >
                          {sub.title}
                        </span>

                        {sub.origin === "AI" && (
                          <Bot className="size-3 text-primary" />
                        )}

                        <button
                          disabled={busy}
                          aria-label="Excluir subtarefa"
                          onClick={() =>
                            void runAction(() =>
                              deleteSubtask(task.id, sub.id)
                            )
                          }
                        >
                          <Trash2 className="size-3 text-muted-foreground" />
                        </button>
                      </div>
                    ))}

                    <div className="flex items-center gap-2">
                      <input
                        value={subtaskTitle}
                        onChange={(e) =>
                          setSubtaskTitle(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            addSubtask(task.id)
                          }
                        }}
                        placeholder="Nova subtarefa"
                        className="flex-1 min-w-0 bg-muted rounded-lg px-2 py-2 text-xs outline-none"
                      />

                      <button
                        disabled={busy || !subtaskTitle.trim()}
                        onClick={() => addSubtask(task.id)}
                        className="text-primary"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>

                    <button
                        onClick={() => onNavigate("focus", task.id)}
                        className="flex items-center gap-2 text-primary"
                    >
                      <ChevronRight className="size-3" />
                      <span className="text-xs font-medium">
                        Entrar no Modo Foco
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal */}
      {showAddModal && (
        <div
          className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              setShowAddModal(false)
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveTask()
            }}
            className="w-full max-h-full overflow-y-auto bg-card border-t border-border rounded-t-3xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingTask ? "Editar tarefa" : "Nova tarefa"}
              </h3>

              <button
                type="button"
                disabled={busy}
                onClick={() => setShowAddModal(false)}
              >
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>

            <input
              autoFocus
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="O que você precisa fazer?"
              className={inputClass}
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição (opcional)"
              rows={2}
              className={inputClass}
            />

            <label className="text-xs text-muted-foreground">
              Categoria
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={cn(inputClass, "mt-1")}
              >
                <option value="">Sem categoria</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-muted-foreground">
              Prioridade
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as Priority)
                }
                className={cn(inputClass, "mt-1")}
              >
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta</option>
              </select>
            </label>

            <label className="text-xs text-muted-foreground">
              Prazo
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className={cn(inputClass, "mt-1")}
              />
            </label>

            <label className="text-xs text-muted-foreground">
              Duração estimada (minutos)
              <input
                type="number"
                min={1}
                step={1}
                value={estimatedMinutes}
                onChange={(e) =>
                  setEstimatedMinutes(e.target.value)
                }
                placeholder="Ex.: 30"
                className={cn(inputClass, "mt-1")}
              />
            </label>

            {error && (
              <p className="text-xs text-red-400">{error}</p>
            )}

            <Button
              type="submit"
              disabled={busy || !title.trim()}
              className="w-full h-11 rounded-xl font-semibold"
            >
              {busy
                ? "Salvando..."
                : editingTask
                  ? "Salvar alterações"
                  : "Criar tarefa"}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
"use client"

import { useState } from "react"
import { DateTime } from "luxon"
import { useAuth } from "@/components/providers/auth-provider"
import { dateTimeField, readDateTimeField } from "@/lib/calendar-time"
import {
  Plus, Search, ChevronDown, Clock, Check,
  Trash2, ChevronRight, Bot,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Modal } from "@/components/ui/modal"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { TaskHistory } from "./task-history"
import { ContextActions } from "@/components/ui/context-actions"
import { tasksApi } from "@/lib/api/tasks"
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

function formatDeadline(value: string | null, timezone: string) {
  if (!value) return "Sem prazo"
  const date = DateTime.fromISO(value, { zone: timezone })
  const today = DateTime.now().setZone(timezone)
  if (date.hasSame(today, "day")) return "Hoje"
  if (date.hasSame(today.plus({ days: 1 }), "day")) return "Amanhã"
  return date.setLocale("pt-BR").toFormat("dd MMM")
}

export function TasksScreen({
  onNavigate,
}: {
        onNavigate: (s: string, taskId?: string) => void
}) {
  const { user } = useAuth()
  const timezone = user?.timezone ?? "America/Sao_Paulo"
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
  const [showHistory, setShowHistory] = useState(false)
  const [expandedTask, setExpandedTask] = useState<string | null>(null)

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState<Priority>("MEDIUM")
  const [categoryId, setCategoryId] = useState("")
  const [dueAt, setDueAt] = useState("")
  const [deadlineError, setDeadlineError] = useState("")
  const [estimatedMinutes, setEstimatedMinutes] = useState("")
  const [subtaskTitle, setSubtaskTitle] = useState("")

  const [busy, setBusy] = useState(false)

  const filters = [
    { id: "Todas", name: "Todas" },
    { id: "Hoje", name: "Hoje" },
    { id: "Alta", name: "Alta" },
    { id: "Pendentes", name: "Pendentes" },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
    })),
  ]

  const filtered = tasks.filter((task) => {
    if (task.status === "COMPLETED") return false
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
        return formatDeadline(task.dueAt, timezone) === "Hoje"
      case "Alta":
        return task.priority === "HIGH"
      case "Pendentes":
        return (
          task.status === "PENDING" ||
          task.status === "IN_PROGRESS"
        )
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
    setDueAt(dateTimeField(task?.dueAt, timezone))
    setDeadlineError("")
    setEstimatedMinutes(
      task?.estimatedMinutes?.toString() ?? ""
    )
    setShowAddModal(true)
  }

  function saveTask() {
    if (!title.trim()) return

    const deadline = readDateTimeField(dueAt, timezone, editingTask?.dueAt)
    if (deadline === undefined) {
      setDeadlineError("Informe um prazo válido no seu fuso horário.")
      return
    }
    setDeadlineError("")

    void runAction(async () => {
      const data = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        categoryId: categoryId || null,
        dueAt: deadline,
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

      <div className="mx-5 mb-4 flex gap-2" role="group" aria-label="Listas de tarefas">
        <Button variant={!showHistory ? "secondary" : "ghost"} aria-pressed={!showHistory} className="min-h-11" onClick={() => setShowHistory(false)}>Em aberto</Button>
        <Button variant={showHistory ? "secondary" : "ghost"} aria-pressed={showHistory} className="min-h-11" onClick={() => setShowHistory(true)}>Histórico</Button>
      </div>
      {showHistory ? <TaskHistory timezone={timezone} onReopen={async id => { await tasksApi.complete(id, false); await reload() }} /> : <>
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

            <Progress aria-label="Progresso geral das tarefas" value={progress} className="h-2" />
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
            aria-label="Buscar tarefa"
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
                    aria-label={`${completed ? "Reabrir" : "Concluir"} ${task.title}`}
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
                        · {formatDeadline(task.dueAt, timezone)}
                      </span>

                      {task.dueAt && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(task.dueAt).toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit", timeZone: timezone }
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
                          aria-label="Progresso das subtarefas"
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

                    <ContextActions label={`Ações de ${task.title}`} disabled={busy} actions={[
                      { label: "Editar", run: () => openModal(task) },
                      { label: "Concluir", run: () => void runAction(() => toggleTask(task)) },
                      ...(task.status !== "CANCELLED" ? [
                        { label: "Planejar no calendário", run: () => onNavigate("calendar", task.id) },
                        { label: "Iniciar foco", run: () => onNavigate("focus", task.id) },
                      ] : []),
                      { label: "Arquivar", run: () => {
                        if (window.confirm("Arquivar esta tarefa? Ela continuará acessível no histórico."))
                          void runAction(() => deleteTask(task.id))
                      } },
                    ]} />
                    <button
                      onClick={() => {
                        setExpandedTask(
                          isExpanded ? null : task.id
                        )
                        setSubtaskTitle("")
                      }}
                      className="size-11 rounded-lg bg-muted flex items-center justify-center"
                      aria-label="Detalhes e subtarefas" aria-expanded={isExpanded}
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

      </>}

      {/* Modal */}
      {showAddModal && (
        <Modal title={editingTask ? "Editar tarefa" : "Nova tarefa"} busy={busy} onClose={() => setShowAddModal(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveTask()
            }}
            className="flex flex-col gap-3"
          >
            <input
              aria-label="Título da tarefa"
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
              aria-label="Descrição"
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

            {(deadlineError || error) && (
              <p className="text-xs text-red-400">{deadlineError || error}</p>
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
        </Modal>
      )}
    </div>
  )
}
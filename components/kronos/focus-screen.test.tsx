import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import type { FocusSession } from "@/lib/types/focus"
import { FocusScreen } from "./focus-screen"

const api = vi.hoisted(() => ({
  create: vi.fn(),
  active: vi.fn<() => Promise<FocusSession | null>>(),
  resume: vi.fn<(id: string) => Promise<FocusSession>>(),
}))

const taskList = vi.hoisted(() => vi.fn())
vi.mock("@/lib/api/tasks", () => ({ tasksApi: { list: taskList } }))
vi.mock("@/lib/api/focus", () => ({ focusApi: api }))

const date = "2026-12-06T12:00:00.000Z"
const paused: FocusSession = {
  id: "synthetic-focus",
  phase: "FOCUS",
  status: "PAUSED",
  plannedSeconds: 1500,
  elapsedSeconds: 120,
  startedAt: date,
  lastResumedAt: null,
  endedAt: null,
  taskId: null,
  subtaskId: null,
  createdAt: date,
  updatedAt: date,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

it("reloads the server session when another tab broadcasts a timer change", async () => {
  let deliver: (() => void) | undefined
  vi.stubGlobal("BroadcastChannel", class {
    set onmessage(listener: () => void) { deliver = listener }
    close() {}
  })

  api.active.mockResolvedValueOnce(paused)
  render(<FocusScreen taskId={null} onNavigate={vi.fn()} />)
  await screen.findByRole("button", { name: "Iniciar" })
  await waitFor(() => expect(deliver).toBeTypeOf("function"))

  api.active.mockResolvedValueOnce({
    ...paused,
    status: "RUNNING",
    lastResumedAt: new Date().toISOString(),
  })
  deliver?.()

  expect(await screen.findByRole("button", { name: "Pausar" })).toBeTruthy()
  expect(api.active).toHaveBeenCalledTimes(2)
})

it("reconciles a stale timer after a rejected transition", async () => {
  api.active.mockResolvedValueOnce(paused).mockResolvedValueOnce(null)
  api.resume.mockRejectedValueOnce(new Error("Session cannot be resumed"))
  render(<FocusScreen taskId={null} onNavigate={vi.fn()} />)
  fireEvent.click(await screen.findByRole("button", { name: "Iniciar" }))
  await screen.findByText("Session cannot be resumed")
  expect(api.resume).toHaveBeenCalledWith(paused.id)
  expect(api.active).toHaveBeenCalledTimes(2)
})

it("searches eligible tasks and starts Focus with the selected subtask", async () => {
  const task = {
    id: "task", title: "Preparar resumo", status: "PENDING",
    subtasks: [{ id: "step", title: "Revisar introdução", completedAt: null }],
  }
  taskList.mockResolvedValue([task, { ...task, id: "other", title: "Ler", status: "PENDING" }])
  const linked = { ...paused, taskId: task.id, subtaskId: "step" }
  api.active.mockResolvedValue(null)
  api.create.mockResolvedValue(linked)
  api.resume.mockResolvedValue({ ...linked, status: "RUNNING", lastResumedAt: new Date().toISOString() })

  render(<FocusScreen taskId={null} onNavigate={vi.fn()} />)
  fireEvent.click(await screen.findByRole("button", { name: "Escolher atividade" }))
  fireEvent.change(await screen.findByLabelText("Pesquisar tarefa"), { target: { value: "resumo" } })
  expect(screen.queryByRole("option", { name: "Ler" })).toBeNull()
  fireEvent.change(screen.getByLabelText("Tarefa do foco"), { target: { value: task.id } })
  fireEvent.change(screen.getByLabelText("Subtarefa do foco"), { target: { value: "step" } })
  fireEvent.click(screen.getByRole("button", { name: "Iniciar" }))

  await screen.findByRole("button", { name: "Pausar" })
  expect(api.create).toHaveBeenCalledWith({ phase: "FOCUS", plannedSeconds: 1500, taskId: task.id, subtaskId: "step" })
})

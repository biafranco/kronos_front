import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { TaskHistory } from "./task-history"

const history = vi.hoisted(() => vi.fn())
vi.mock("@/lib/api/tasks", () => ({ tasksApi: { history } }))
afterEach(cleanup)

it("shows completion details and refreshes history after the server reopens a task", async () => {
  history.mockResolvedValueOnce([{
    id: "first", title: "Entregar resumo", completedAt: "2026-12-06T14:00:00Z",
    subtasks: [{ id: "sub", title: "Revisar", completedAt: null }],
  }]).mockResolvedValueOnce([]).mockResolvedValueOnce([])
  const reopen = vi.fn().mockResolvedValue(undefined)
  render(<TaskHistory timezone="America/Sao_Paulo" onReopen={reopen} />)
  await screen.findByRole("heading", { name: "Entregar resumo" })
  expect(screen.getByText(/Concluída em/)).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Reabrir" }))
  await screen.findByText("Nenhuma tarefa encontrada nesta seção.")
  expect(reopen).toHaveBeenCalledWith("first")
  fireEvent.click(screen.getByRole("button", { name: "Arquivadas" }))
  await screen.findByText("Nenhuma tarefa encontrada nesta seção.")
  expect(history).toHaveBeenLastCalledWith("archived", "", undefined)
})

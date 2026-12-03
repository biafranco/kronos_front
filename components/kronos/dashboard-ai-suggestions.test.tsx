import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { aiApi } from "@/lib/api/ai"
import type { AISuggestion } from "@/lib/types/ai"
import { DashboardAISuggestions } from "./dashboard-ai-suggestions"

vi.mock("@/lib/api/ai", () => ({
  aiApi: {
    listDashboardSuggestions: vi.fn(),
    generateDashboardSuggestions: vi.fn(),
    resolveSuggestion: vi.fn(),
  },
}))

function proposal(id: string, changes: Partial<AISuggestion> = {}): AISuggestion {
  return {
    id, title: `Proposta ${id}`, reason: "Organizar o dia", status: "PENDING",
    type: "CREATE_ACTIVITY", payload: { kind: "task", title: `Tarefa ${id}` },
    evidence: { labels: [] }, taskId: null, resolvedAt: null,
    createdAt: "2030-01-01T00:00:00Z", expiresAt: new Date(Date.now() + 60_000).toISOString(),
    ...changes,
  }
}

const list = vi.mocked(aiApi.listDashboardSuggestions)
const generate = vi.mocked(aiApi.generateDashboardSuggestions)
const resolve = vi.mocked(aiApi.resolveSuggestion)
const panel = () => render(<DashboardAISuggestions timezone="America/Sao_Paulo" />)
const generateButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Gerar sugestões" })

describe("Dashboard de sugestões", () => {
  beforeEach(() => vi.resetAllMocks())
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it("limita a três cartões válidos e carrega sem gerar", async () => {
    list.mockResolvedValue([
      proposal("antiga", { expiresAt: new Date(0).toISOString() }),
      proposal("inválida", { evidence: null }),
      proposal("resolvida", { status: "ACCEPTED" }),
      ...["1", "2", "3", "4"].map(id => proposal(id)),
    ])

    panel()

    await screen.findByText("Proposta 3")
    expect(screen.getAllByRole("button", { name: "Rejeitar" })).toHaveLength(3)
    expect(generateButton().disabled).toBe(true)
    expect(screen.queryByText("Proposta antiga")).toBeNull()
    expect(screen.queryByText("Proposta inválida")).toBeNull()
    expect(screen.queryByText("Proposta resolvida")).toBeNull()
    expect(screen.queryByText("Gere uma nova sugestão para revisar esta ação.")).toBeNull()
    expect(generate).not.toHaveBeenCalled()
  })

  it("remove aceitas e rejeitadas, mesmo se chegar uma lista anterior à decisão", async () => {
    const items = ["a", "b", "c"].map(id => proposal(id))
    list.mockResolvedValue(items)
    resolve.mockResolvedValueOnce({ ...items[0], status: "ACCEPTED" })
      .mockResolvedValueOnce({ ...items[1], status: "REJECTED" })

    panel()

    await screen.findByText("Proposta a")
    fireEvent.click(screen.getAllByRole("button", { name: "Aceitar" })[0])
    expect(resolve).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }))
    await waitFor(() => expect(screen.queryByText("Proposta a")).toBeNull())
    fireEvent.click(screen.getAllByRole("button", { name: "Rejeitar" })[0])
    await waitFor(() => expect(screen.queryByText("Proposta b")).toBeNull())
    expect(generateButton().disabled).toBe(false)
    expect(resolve.mock.calls).toEqual([["a", "accept"], ["b", "reject"]])
    expect(screen.getByText("Proposta c")).toBeTruthy()
  })

  it("substitui a lista com o retorno da geração sob demanda", async () => {
    const current = proposal("1")
    list.mockResolvedValue([current])
    generate.mockResolvedValue([current, proposal("2"), proposal("3")])

    panel()

    await screen.findByText("Proposta 1")
    fireEvent.click(generateButton())
    await screen.findByText("Proposta 3")
    expect(screen.getAllByText("Proposta 1")).toHaveLength(1)
    expect(generate).toHaveBeenCalledTimes(1)
    expect(generateButton().disabled).toBe(true)
  })

  it("revalida após uma alteração manual no dashboard", async () => {
    list.mockResolvedValueOnce([proposal("pendente")]).mockResolvedValueOnce([])
    const view = panel()
    await screen.findByText("Proposta pendente")

    view.rerender(<DashboardAISuggestions timezone="America/Sao_Paulo" activityRevision={1} />)

    await screen.findByText("Nenhuma sugestão pendente.")
    expect(screen.queryByText("Proposta pendente")).toBeNull()
    expect(generate).not.toHaveBeenCalled()
  })

  it("mantém o aviso de capacidade visível após aplicar uma proposta", async () => {
    const item = proposal("plano")
    list.mockResolvedValueOnce([item]).mockResolvedValue([])
    resolve.mockResolvedValue({
      ...item,
      status: "ACCEPTED",
      evidence: { warnings: ["A agenda ultrapassa a capacidade diária em 02/12/2026."] },
    })
    panel()

    await screen.findByText("Proposta plano")
    fireEvent.click(screen.getByRole("button", { name: "Aceitar" }))
    expect(resolve).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }))

    expect(await screen.findByText("A agenda ultrapassa a capacidade diária em 02/12/2026.")).toBeTruthy()
    expect(screen.queryByText("Proposta plano")).toBeNull()
  })

  it("retira a sugestão ao vencer e mostra o estado vazio", async () => {
    vi.useFakeTimers()
    list.mockResolvedValue([proposal("temporária", { expiresAt: new Date(Date.now() + 1000).toISOString() })])
    panel()
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(screen.getByText("Proposta temporária")).toBeTruthy()
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(screen.queryByText("Proposta temporária")).toBeNull()
    expect(screen.getByText("Nenhuma sugestão pendente.")).toBeTruthy()
    expect(generateButton().disabled).toBe(false)
  })
})

import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { apiFetch } from "@/lib/api/client"
import { ArchivedActivities } from "./archived-activities"

vi.mock("@/lib/api/client", () => ({ apiFetch: vi.fn() }))

it("searches archived habits and recovers after failing to load another page", async () => {
  const rows = Array.from({ length: 25 }, (_, id) => ({
    id: String(id), title: `Leitura ${id}`, description: null, archivedAt: "2026-12-06T18:00:00Z",
  }))
  vi.mocked(apiFetch).mockResolvedValueOnce([]).mockResolvedValueOnce(rows).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(rows)
  render(<ArchivedActivities kind="habits" timezone="America/Sao_Paulo" />)
  fireEvent.click(screen.getByRole("button", { name: "Hábitos arquivados" }))
  await screen.findByText("Nenhuma atividade arquivada encontrada.")
  fireEvent.change(screen.getByLabelText("Buscar arquivadas"), { target: { value: "Leitura" } })
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }))
  await screen.findByText("Leitura 24")
  fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }))
  fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }))
  await waitFor(() => expect(apiFetch).toHaveBeenLastCalledWith("/habits?history=archived&limit=25&q=Leitura"))
  expect(await screen.findByText("Leitura 24")).toBeTruthy()
})

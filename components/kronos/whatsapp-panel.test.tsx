import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { whatsappApi } from "@/lib/api/whatsapp"
import { WhatsAppPanel } from "./whatsapp-panel"

vi.mock("@/lib/api/whatsapp", () => ({
  whatsappApi: { connection: vi.fn(), history: vi.fn(), generate: vi.fn(), unlink: vi.fn() },
}))

const disconnected = { available: true, linked: false, phone: null, verifiedAt: null, pendingUntil: null }

describe("Aba WhatsApp", () => {
  beforeEach(() => vi.resetAllMocks())
  afterEach(() => { cleanup(); vi.restoreAllMocks() })

  it("indica configuração indisponível sem oferecer geração de código", async () => {
    vi.mocked(whatsappApi.connection).mockResolvedValue({ ...disconnected, available: false })
    vi.mocked(whatsappApi.history).mockResolvedValue([])
    render(<WhatsAppPanel />)
    expect(await screen.findByText("Número de teste indisponível.")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Gerar código" })).toBeNull()
  })

  it("gera código no app e abre o número de teste sem incluir o código na URL", async () => {
    const expiresAt = new Date(Date.now() + 600_000).toISOString()
    vi.mocked(whatsappApi.connection).mockResolvedValueOnce(disconnected)
      .mockResolvedValue({ ...disconnected, pendingUntil: expiresAt })
    vi.mocked(whatsappApi.history).mockResolvedValue([])
    vi.mocked(whatsappApi.generate).mockResolvedValue({ code: "00001234", expiresAt, testNumber: "15550001111" })
    render(<WhatsAppPanel />)
    const input = await screen.findByLabelText("Seu telefone cadastrado para teste")
    fireEvent.change(input, { target: { value: "+5511999999999" } })
    fireEvent.click(screen.getByRole("button", { name: "Gerar código" }))
    expect(await screen.findByText("vincular 00001234")).toBeTruthy()
    expect(whatsappApi.generate).toHaveBeenCalledExactlyOnceWith("+5511999999999")
    expect(screen.getByRole("link").getAttribute("href")).toBe("https://wa.me/15550001111")
  })

  it("desvincula o telefone e preserva o histórico da conta", async () => {
    vi.mocked(whatsappApi.connection).mockResolvedValueOnce({
      ...disconnected, linked: true, phone: "5511999999999",
    }).mockResolvedValue(disconnected)
    vi.mocked(whatsappApi.history).mockResolvedValue([
      { id: "1", inbound: true, content: "agenda hoje", createdAt: "2030-01-01T12:00:00Z" },
    ])
    vi.mocked(whatsappApi.unlink).mockResolvedValue({ linked: false })
    vi.spyOn(window, "confirm").mockReturnValue(true)
    render(<WhatsAppPanel />)
    fireEvent.click(await screen.findByRole("button", { name: "Desvincular telefone" }))
    await waitFor(() => expect(screen.getByText("Telefone não vinculado.")).toBeTruthy())
    expect(whatsappApi.unlink).toHaveBeenCalledTimes(1)
    expect(screen.getByText("agenda hoje")).toBeTruthy()
  })
})

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { SettingsScreen } from "./settings-screen"

const { updatePreferences, refreshUser } = vi.hoisted(() => ({
  updatePreferences: vi.fn().mockResolvedValue({}),
  refreshUser: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/api/users", () => ({ usersApi: { updatePreferences } }))
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: { preferences: { discoverableByEmail: true, dailyWorkloadLimitMinutes: 45 } },
    refreshUser,
  }),
}))

afterEach(cleanup)

it("saves the email discovery opt-out with the existing daily workload limit", async () => {
  render(<SettingsScreen onBack={vi.fn()} />)
  fireEvent.click(screen.getByRole("checkbox", { name: "Permitir que me encontrem pelo e-mail exato" }))
  fireEvent.click(screen.getByRole("button", { name: "Salvar configurações" }))
  await screen.findByText("Configurações salvas.")
  expect(updatePreferences).toHaveBeenCalledWith({
    discoverableByEmail: false,
    dailyWorkloadLimitMinutes: 45,
  })
  expect(refreshUser).toHaveBeenCalledOnce()
})

it("announces save failure and preserves the selected workload choice for retry", async () => {
  vi.clearAllMocks()
  updatePreferences.mockRejectedValueOnce(new Error("Serviço indisponível."))
  render(<SettingsScreen onBack={vi.fn()} />)
  const limit = screen.getByRole<HTMLInputElement>("checkbox", { name: "Limite diário de atividades" })
  fireEvent.click(limit)
  const save = screen.getByRole("button", { name: "Salvar configurações" })
  fireEvent.click(save)

  expect((await screen.findByRole("alert")).textContent).toContain("Serviço indisponível.")
  expect(limit.checked).toBe(false)
  expect(refreshUser).not.toHaveBeenCalled()

  fireEvent.click(save)
  await screen.findByText("Configurações salvas.")
  expect(updatePreferences).toHaveBeenLastCalledWith({
    discoverableByEmail: true,
    dailyWorkloadLimitMinutes: null,
  })
})

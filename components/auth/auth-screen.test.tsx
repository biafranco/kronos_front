import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AuthScreen } from "./auth-screen"

const auth = vi.hoisted(() => ({
  login: vi.fn<() => Promise<void>>(),
  register: vi.fn<() => Promise<void>>(),
}))

vi.mock("@/lib/auth/keycloak", () => ({
  getKeycloak: () => ({ login: auth.login, register: auth.register }),
}))

describe("EntreTempo authentication entry", () => {
  afterEach(cleanup)

  beforeEach(() => {
    auth.login.mockReset().mockResolvedValue(undefined)
    auth.register.mockReset().mockResolvedValue(undefined)
  })

  it("starts the Keycloak OIDC login", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }))
    await waitFor(() => expect(auth.login).toHaveBeenCalledWith({ redirectUri: window.location.origin }))
  })

  it("opens Keycloak self-registration instead of collecting a local password", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }))
    await waitFor(() => expect(auth.register).toHaveBeenCalledWith({ redirectUri: window.location.origin }))
  })

  it("routes recovery to the Keycloak login and explains the secure reset link", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }))
    await waitFor(() => expect(auth.login).toHaveBeenCalled())
    expect((await screen.findByRole("status")).textContent).toContain("Esqueceu a senha?")
  })

  it("shows a localized error when Keycloak cannot be opened", async () => {
    auth.login.mockRejectedValueOnce(new Error("network"))
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível abrir a autenticação")
  })
})

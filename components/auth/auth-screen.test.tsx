import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AuthScreen } from "./auth-screen"

const auth = vi.hoisted(() => ({ navigate: vi.fn() }))

vi.mock("@/lib/auth/web", () => ({ navigateAuth: auth.navigate }))

describe("Kronos authentication entry", () => {
  afterEach(cleanup)

  beforeEach(() => {
    auth.navigate.mockReset().mockResolvedValue(undefined)
  })

  it("starts the Keycloak OIDC login", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }))
    await waitFor(() => expect(auth.navigate).toHaveBeenCalledWith("login"))
  })

  it("opens Keycloak self-registration instead of collecting a local password", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }))
    await waitFor(() => expect(auth.navigate).toHaveBeenCalledWith("register"))
  })

  it("routes recovery to the Keycloak login and explains the secure reset link", async () => {
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }))
    await waitFor(() => expect(auth.navigate).toHaveBeenCalledWith("recovery"))
    expect((await screen.findByRole("status")).textContent).toContain("Esqueceu a senha?")
  })

  it("shows a localized error when Keycloak cannot be opened", async () => {
    auth.navigate.mockRejectedValueOnce(new Error("network"))
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível abrir a autenticação")
  })
})

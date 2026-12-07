import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { GuideScreen } from "./guide-screen"

it("keeps help topics collapsed until requested and offers a return to the profile", () => {
  const onBack = vi.fn()
  render(<GuideScreen onBack={onBack} />)
  const topic = screen.getByText("Assistente de IA")
  const details = topic.closest("details")
  expect(details?.open).toBe(false)
  fireEvent.click(topic)
  expect(details?.open).toBe(true)
  expect(details?.textContent).toContain("Router")
  fireEvent.click(screen.getByRole("button", { name: "Voltar ao perfil" }))
  expect(onBack).toHaveBeenCalledOnce()
})

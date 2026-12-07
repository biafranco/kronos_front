import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { completeOnboarding } from "@/lib/api/onboarding"
import { Onboarding } from "./onboarding"

vi.mock("@/lib/api/onboarding", () => ({ completeOnboarding: vi.fn(async () => undefined) }))

it("restores the selected onboarding step after interruption", () => {
  const draftKey = "kronos-test-onboarding"
  const first = render(<Onboarding draftKey={draftKey} onComplete={vi.fn()} />)
  fireEvent.click(screen.getByRole("button", { name: "Começar agora" }))
  first.unmount()
  render(<Onboarding draftKey={draftKey} onComplete={vi.fn()} />)
  expect(screen.getByRole("button", { name: "Estudar" })).toBeTruthy()
  sessionStorage.removeItem(draftKey)
})

it("saves the initial configuration before completing onboarding", async () => {
  const onComplete = vi.fn()
  render(<Onboarding onComplete={onComplete} />)
  fireEvent.click(screen.getByRole("button", { name: "Usar configuração inicial" }))
  await waitFor(() => expect(onComplete).toHaveBeenCalledOnce())
  expect(completeOnboarding).toHaveBeenCalledWith({
    mainObjective: "PERSONAL", challenges: [], organizationStyle: "SIMPLE", dailyAvailabilityMinutes: 30,
  })
})

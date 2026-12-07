import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { calendarPeriod } from "@/hooks/use-calendar-period"
import { CalendarPeriod } from "./calendar-period"

afterEach(cleanup)

it("navigates periods, identifies today and exposes warnings without color", () => {
  const { weekDays, monthDays } = calendarPeriod("2026-12-06", "America/Sao_Paulo")
  const select = vi.fn()
  const navigate = vi.fn()
  const setView = vi.fn()
  render(<CalendarPeriod selected="2026-12-06" today="2026-12-06" view="week" week={weekDays} month={monthDays}
    select={select} navigate={navigate} setView={setView} summarize={date => date === "2026-12-06"
      ? { count: 2, conflict: true, overloaded: true } : undefined} />)
  const today = screen.getByRole("button", { name: /2 atividades, conflito, capacidade excedida/ })
  expect(today.getAttribute("aria-current")).toBe("date")
  expect(today.getAttribute("aria-pressed")).toBe("true")
  fireEvent.click(today)
  fireEvent.click(screen.getByRole("button", { name: "Próximo período" }))
  fireEvent.click(screen.getByRole("button", { name: "Mês" }))
  expect(select).toHaveBeenCalledWith("2026-12-06")
  expect(navigate).toHaveBeenCalledWith(1)
  expect(setView).toHaveBeenCalledWith("month")
})

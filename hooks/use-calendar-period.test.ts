import { expect, it } from "vitest"
import { calendarPeriod } from "./use-calendar-period"

it("uses civil dates for the week and month that cross a year boundary", () => {
  const period = calendarPeriod("2024-12-31", "America/New_York")
  expect(period).toMatchObject({ from: "2024-12-01", to: "2025-01-04" })
  expect(period.weekDays.map(day => day.toISODate())).toEqual([
    "2024-12-29", "2024-12-30", "2024-12-31", "2025-01-01", "2025-01-02", "2025-01-03", "2025-01-04",
  ])
  expect(calendarPeriod("2024-02-29", "Pacific/Auckland").monthDays).toHaveLength(29)
})

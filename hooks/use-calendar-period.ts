"use client"

import { useState } from "react"
import { DateTime } from "luxon"

export type CalendarView = "day" | "week" | "month"

export function calendarPeriod(date: string, timezone: string) {
  const selected = DateTime.fromISO(date, { zone: timezone }).startOf("day")
  const monthStart = selected.startOf("month")
  const monthEnd = selected.endOf("month")
  const weekStart = selected.minus({ days: selected.weekday % 7 })
  const weekEnd = weekStart.plus({ days: 6 })
  return {
    selected, monthStart, weekStart, weekEnd,
    from: DateTime.min(monthStart, weekStart).toISODate()!,
    to: DateTime.max(monthEnd, weekEnd).toISODate()!,
    weekDays: Array.from({ length: 7 }, (_, index) => weekStart.plus({ days: index })),
    monthDays: Array.from({ length: monthStart.daysInMonth ?? 0 }, (_, index) => monthStart.plus({ days: index })),
  }
}

export function useCalendarPeriod(timezone: string) {
  const today = DateTime.now().setZone(timezone).toISODate()!
  const [selectedDate, setSelectedDate] = useState(today)
  const [view, setView] = useState<CalendarView>("day")

  function navigate(direction: number, unit: CalendarView = view) {
    setSelectedDate(previous => {
      const date = DateTime.fromISO(previous, { zone: timezone })
      const adjustment = unit === "month" ? { months: direction }
        : unit === "week" ? { weeks: direction } : { days: direction }
      return date.plus(adjustment).toISODate()!
    })
  }

  return { today, selectedDate, setSelectedDate, view, setView, navigate, ...calendarPeriod(selectedDate, timezone) }
}

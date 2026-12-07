"use client"

import { ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react"
import type { DateTime } from "luxon"
import { Button } from "./button"
import { cn } from "@/lib/utils"
import type { CalendarView } from "@/hooks/use-calendar-period"

type DaySummary = { count: number; conflict: boolean; overloaded: boolean }

export function CalendarPeriod({
  view, setView, selected, today, week, month, select, navigate, summarize,
}: {
  view: CalendarView
  setView: (view: CalendarView) => void
  selected: string
  today: string
  week: DateTime[]
  month: DateTime[]
  select: (date: string) => void
  navigate: (direction: number) => void
  summarize?: (date: string) => DaySummary | undefined
}) {
  const current = month.find(day => day.toISODate() === selected)
  const dates = view === "month" ? month : week
  const dateTitle = view === "month" ? current?.setLocale("pt-BR").toFormat("MMMM yyyy")
    : view === "week" ? `${week[0]?.toFormat("dd/MM")} – ${week.at(-1)?.toFormat("dd/MM")}`
    : current?.setLocale("pt-BR").toFormat("cccc, dd 'de' MMMM")

  return <section aria-label="Período da agenda" className="space-y-3 rounded-2xl border border-border bg-card p-2 sm:p-4">
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Visualização">
      {([["day", "Dia"], ["week", "Semana"], ["month", "Mês"]] as const).map(([value, label]) => (
        <Button key={value} type="button" variant={view === value ? "secondary" : "ghost"}
          aria-pressed={view === value} className="min-h-11" onClick={() => setView(value)}>{label}</Button>
      ))}
    </div>
    <div className="flex items-center justify-between gap-1">
      <Button type="button" variant="ghost" className="size-11" aria-label="Período anterior" onClick={() => navigate(-1)}><ChevronLeft /></Button>
      <h2 aria-live="polite" className="text-center text-sm font-semibold capitalize">{dateTitle}</h2>
      <Button type="button" variant="ghost" className="size-11" aria-label="Próximo período" onClick={() => navigate(1)}><ChevronRight /></Button>
    </div>
    <div className="grid grid-cols-7 gap-y-1">
      {view === "month" && (["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(label =>
        <span key={label} className="text-center text-[11px] text-muted-foreground">{label}</span>))}
      {view === "month" && Array.from({ length: month[0]?.weekday % 7 || 0 }, (_, index) => <span key={index} aria-hidden="true" />)}
      {dates.map(day => {
        const date = day.toISODate()!
        const data = summarize?.(date)
        const alerts = [data?.conflict && "conflito", data?.overloaded && "capacidade excedida"].filter(Boolean)
        const dateLabel = day.setLocale("pt-BR").toLocaleString({ weekday: "long", month: "long", day: "numeric", year: "numeric" })
        const description = [data && `${data.count} atividades`, ...alerts, dateLabel].filter(Boolean).join(", ")
        return <Button key={date} type="button" variant={date === selected ? "default" : "ghost"}
          aria-current={date === today ? "date" : undefined} aria-pressed={date === selected}
          className={cn("h-auto min-h-11 min-w-0 flex-col gap-0.5 px-0 py-1", date === today && "underline underline-offset-4")}
          onClick={() => select(date)}>
          {view !== "month" && <span className="text-[10px] capitalize">{day.setLocale("pt-BR").toFormat("ccc")}</span>}
          <span>{day.day}</span>
          {view !== "day" && Boolean(data?.count) && <span aria-hidden="true" className="flex items-center gap-0.5 text-[10px]">
            {data?.count}{alerts.length > 0 && <AlertTriangle className="size-3" />}
          </span>}
          <span className="sr-only">{description}</span>
        </Button>
      })}
    </div>
    <Button type="button" variant="outline" className="min-h-11" onClick={() => select(today)}>Hoje</Button>
  </section>
}

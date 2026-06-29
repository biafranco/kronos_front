"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Plus, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]

type CalendarEvent = {
  id: number
  title: string
  time: string
  duration: string
  type: "event" | "task" | "habit" | "goal"
  overloaded?: boolean
}

const timelineData: Record<string, CalendarEvent[]> = {
  "2026-06-21": [
    { id: 1, title: "Aula de Cálculo III", time: "08:00", duration: "1h30", type: "event" },
    { id: 2, title: "Beber água (hábito)", time: "09:00", duration: "5min", type: "habit" },
    { id: 3, title: "Revisar introdução da monografia", time: "10:00", duration: "2h", type: "task" },
    { id: 4, title: "Call com mentor", time: "11:00", duration: "45min", type: "event", overloaded: true },
    { id: 5, title: "Almoço e descanso", time: "12:00", duration: "1h", type: "habit" },
    { id: 6, title: "Reunião de alinhamento", time: "15:30", duration: "1h", type: "event" },
    { id: 7, title: "Meta: 3h de estudo", time: "16:30", duration: "1h", type: "goal" },
    { id: 8, title: "Enviar relatório semanal", time: "18:00", duration: "30min", type: "task" },
    { id: 9, title: "Exercícios (hábito)", time: "19:00", duration: "45min", type: "habit" },
  ],
  "2026-06-22": [
    { id: 10, title: "Criar poster do TCC", time: "09:00", duration: "3h", type: "task" },
    { id: 11, title: "Reunião com orientador", time: "14:00", duration: "1h", type: "event" },
  ],
  "2026-06-23": [
    { id: 12, title: "Revisão geral do TCC", time: "10:00", duration: "4h", type: "task", overloaded: true },
    { id: 13, title: "Academia", time: "07:00", duration: "1h", type: "habit" },
  ],
}

const typeConfig = {
  event: { color: "bg-[oklch(0.62_0.18_230)]", label: "Evento", text: "text-[oklch(0.62_0.18_230)]", border: "border-[oklch(0.62_0.18_230/30%)]", bg: "bg-[oklch(0.62_0.18_230/12%)]" },
  task: { color: "bg-[oklch(0.65_0.16_155)]", label: "Tarefa", text: "text-[oklch(0.65_0.16_155)]", border: "border-[oklch(0.65_0.16_155/30%)]", bg: "bg-[oklch(0.65_0.16_155/12%)]" },
  habit: { color: "bg-[oklch(0.70_0.18_55)]", label: "Hábito", text: "text-[oklch(0.70_0.18_55)]", border: "border-[oklch(0.70_0.18_55/30%)]", bg: "bg-[oklch(0.70_0.18_55/12%)]" },
  goal: { color: "bg-[oklch(0.65_0.20_300)]", label: "Meta", text: "text-[oklch(0.65_0.20_300)]", border: "border-[oklch(0.65_0.20_300/30%)]", bg: "bg-[oklch(0.65_0.20_300/12%)]" },
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

export function CalendarScreen() {
  const today = new Date(2026, 5, 21)
  const [currentMonth, setCurrentMonth] = useState(5)
  const [currentYear, setCurrentYear] = useState(2026)
  const [selectedDate, setSelectedDate] = useState("2026-06-21")
  const [view, setView] = useState<"day" | "week" | "month">("day")

  const daysInMonth = getDaysInMonth(currentYear, currentMonth)
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth)

  const events = timelineData[selectedDate] || []
  const hasOverload = events.some((e) => e.overloaded)

  function prevMonth() {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear((y) => y - 1) }
    else setCurrentMonth((m) => m - 1)
  }
  function nextMonth() {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear((y) => y + 1) }
    else setCurrentMonth((m) => m + 1)
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(2026, 5, 19 + i)
    return { day: d.getDate(), label: DAYS[d.getDay()], date: `2026-06-${String(d.getDate()).padStart(2, "0")}` }
  })

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Calendário</h1>
          <p className="text-xs text-muted-foreground">Visão integrada do seu tempo</p>
        </div>
        <button className="size-9 rounded-xl bg-primary flex items-center justify-center">
          <Plus className="size-4 text-primary-foreground" />
        </button>
      </div>

      {/* View tabs */}
      <div className="px-5 mb-4">
        <div className="flex bg-muted rounded-xl p-1 gap-1">
          {(["day", "week", "month"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all",
                view === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              {v === "day" ? "Dia" : v === "week" ? "Semana" : "Mês"}
            </button>
          ))}
        </div>
      </div>

      {/* Month calendar */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <button onClick={prevMonth} className="size-7 rounded-lg bg-muted flex items-center justify-center">
              <ChevronLeft className="size-4 text-muted-foreground" />
            </button>
            <p className="text-sm font-semibold text-foreground">
              {MONTHS[currentMonth]} {currentYear}
            </p>
            <button onClick={nextMonth} className="size-7 rounded-lg bg-muted flex items-center justify-center">
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          </div>
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-xs text-muted-foreground font-medium py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              const isToday = day === 21 && currentMonth === 5 && currentYear === 2026
              const isSelected = dateStr === selectedDate
              const hasEvents = !!timelineData[dateStr]
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={cn(
                    "flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-all",
                    isSelected ? "bg-primary" : isToday ? "bg-primary/20" : "hover:bg-muted"
                  )}
                >
                  <span className={cn(
                    "text-sm font-medium",
                    isSelected ? "text-primary-foreground" : isToday ? "text-primary" : "text-foreground"
                  )}>
                    {day}
                  </span>
                  {hasEvents && (
                    <div className={cn("size-1 rounded-full", isSelected ? "bg-primary-foreground/60" : "bg-primary")} />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Color legend */}
      <div className="px-5 mb-4 flex items-center gap-4 flex-wrap">
        {Object.entries(typeConfig).map(([key, cfg]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div className={cn("size-2 rounded-full", cfg.color)} />
            <span className="text-xs text-muted-foreground">{cfg.label}</span>
          </div>
        ))}
      </div>

      {/* Overload warning */}
      {hasOverload && (
        <div className="px-5 mb-3">
          <div className="flex items-center gap-2 bg-[oklch(0.62_0.22_25/10%)] border border-[oklch(0.62_0.22_25/30%)] rounded-xl px-3 py-2.5">
            <AlertTriangle className="size-3.5 text-[oklch(0.62_0.22_25)] flex-shrink-0" />
            <p className="text-xs text-[oklch(0.62_0.22_25)]">Dia com sobreposição detectada — IA sugere reorganizar o horário das 11h</p>
          </div>
        </div>
      )}

      {/* Day timeline */}
      <div className="px-5 mb-3">
        <p className="text-sm font-semibold text-foreground mb-3">
          {view === "week" ? "Semana" : "Agenda do dia"} — {selectedDate.split("-").reverse().join("/")}
        </p>

        {view === "week" ? (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
            {weekDays.map((wd) => {
              const evts = timelineData[wd.date] || []
              return (
                <div
                  key={wd.date}
                  onClick={() => { setSelectedDate(wd.date); setView("day") }}
                  className={cn(
                    "flex-shrink-0 w-20 bg-card border rounded-2xl p-3 flex flex-col gap-2 cursor-pointer",
                    wd.date === selectedDate ? "border-primary" : "border-border"
                  )}
                >
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">{wd.label}</p>
                    <p className={cn("text-lg font-bold", wd.date === "2026-06-21" ? "text-primary" : "text-foreground")}>{wd.day}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    {evts.slice(0, 3).map((e) => (
                      <div key={e.id} className={cn("h-1.5 rounded-full", typeConfig[e.type].color)} />
                    ))}
                    {evts.length > 3 && (
                      <p className="text-xs text-muted-foreground">+{evts.length - 3}</p>
                    )}
                    {evts.length === 0 && <p className="text-xs text-muted-foreground text-center">Livre</p>}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {events.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center">
                <p className="text-sm text-muted-foreground">Nenhum evento neste dia</p>
                <p className="text-xs text-muted-foreground mt-1">Clique em + para adicionar</p>
              </div>
            ) : (
              events.map((event) => {
                const cfg = typeConfig[event.type]
                return (
                  <div
                    key={event.id}
                    className={cn("flex items-start gap-3 p-4 rounded-2xl border", cfg.bg, cfg.border, event.overloaded && "ring-1 ring-[oklch(0.62_0.22_25/40%)]")}
                  >
                    <div className="flex flex-col items-center gap-1 flex-shrink-0 mt-0.5">
                      <p className="text-xs font-semibold text-foreground">{event.time}</p>
                      <div className={cn("w-0.5 h-6 rounded-full", cfg.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{event.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={cn("text-xs rounded-full border-none px-2", `${cfg.bg} ${cfg.text}`)}>
                          {cfg.label}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{event.duration}</span>
                        {event.overloaded && (
                          <Badge className="text-xs rounded-full bg-[oklch(0.62_0.22_25/15%)] text-[oklch(0.62_0.22_25)] border-none px-2">
                            Sobreposição
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}

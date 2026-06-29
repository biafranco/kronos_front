"use client"

import { useState } from "react"
import {
  Home, CheckSquare, CalendarDays, Target, User,
  Timer, Bot, LogOut, Settings, Bell, Award, MessageCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Dashboard } from "./dashboard"
import { TasksScreen } from "./tasks-screen"
import { CalendarScreen } from "./calendar-screen"
import { HabitsGoalsScreen } from "./habits-goals-screen"
import { FocusScreen } from "./focus-screen"
import { AIWhatsAppScreen } from "./ai-whatsapp-screen"

type Screen = "dashboard" | "tasks" | "calendar" | "goals" | "profile" | "focus" | "ai"

const navItems = [
  { id: "dashboard" as Screen, icon: Home, label: "Início" },
  { id: "tasks" as Screen, icon: CheckSquare, label: "Tarefas" },
  { id: "calendar" as Screen, icon: CalendarDays, label: "Agenda" },
  { id: "goals" as Screen, icon: Target, label: "Metas" },
  { id: "profile" as Screen, icon: User, label: "Perfil" },
]

function ProfileScreen({ onNavigate }: { onNavigate: (s: Screen) => void }) {
  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      <div className="px-5 pt-5 pb-3">
        <h1 className="text-xl font-bold text-foreground">Perfil</h1>
        <p className="text-xs text-muted-foreground">Sua conta e configurações</p>
      </div>

      {/* User card */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
          <div className="size-16 rounded-2xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-primary">L</span>
          </div>
          <div className="flex-1">
            <p className="text-base font-bold text-foreground">Lucas Mendes</p>
            <p className="text-sm text-muted-foreground">lucas@email.com</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-2 py-0.5 rounded-full bg-[oklch(0.78_0.18_85/20%)] text-[oklch(0.78_0.18_85)] text-xs font-semibold">
                Guardião do Tempo
              </span>
              <span className="text-xs text-muted-foreground">Nível 12</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="px-5 mb-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: "142", label: "Tarefas", color: "text-[oklch(0.65_0.16_155)]" },
            { value: "21", label: "Dias streak", color: "text-[oklch(0.70_0.18_55)]" },
            { value: "1.840", label: "XP Total", color: "text-[oklch(0.78_0.18_85)]" },
          ].map(({ value, label, color }) => (
            <div key={label} className="bg-card border border-border rounded-2xl p-4 text-center">
              <p className={cn("text-2xl font-bold", color)}>{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Menu items */}
      <div className="px-5 flex flex-col gap-2 mb-6">
        {[
          { icon: Timer, label: "Modo Foco", sublabel: "Sessões Pomodoro", screen: "focus" as Screen, color: "text-[oklch(0.78_0.18_85)]", bg: "bg-[oklch(0.78_0.18_85/15%)]" },
          { icon: Bot, label: "Assistente IA", sublabel: "Chat e decomposição de tarefas", screen: "ai" as Screen, color: "text-primary", bg: "bg-primary/15" },
          { icon: MessageCircle, label: "WhatsApp", sublabel: "Integração com bot", screen: "ai" as Screen, color: "text-[oklch(0.65_0.16_155)]", bg: "bg-[oklch(0.65_0.16_155/15%)]" },
          { icon: Award, label: "Conquistas", sublabel: "Badges e XP", screen: "goals" as Screen, color: "text-[oklch(0.65_0.20_300)]", bg: "bg-[oklch(0.65_0.20_300/15%)]" },
          { icon: Bell, label: "Notificações", sublabel: "Lembretes e alertas", screen: "dashboard" as Screen, color: "text-[oklch(0.62_0.18_230)]", bg: "bg-[oklch(0.62_0.18_230/15%)]" },
          { icon: Settings, label: "Configurações", sublabel: "Conta, tema e preferências", screen: "dashboard" as Screen, color: "text-muted-foreground", bg: "bg-muted" },
        ].map(({ icon: Icon, label, sublabel, screen, color, bg }) => (
          <button
            key={label}
            onClick={() => onNavigate(screen)}
            className="flex items-center gap-3 p-4 bg-card border border-border rounded-2xl hover:border-border/60 transition-all text-left"
          >
            <div className={cn("size-10 rounded-xl flex items-center justify-center flex-shrink-0", bg)}>
              <Icon className={cn("size-4", color)} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">{label}</p>
              <p className="text-xs text-muted-foreground">{sublabel}</p>
            </div>
            <div className="size-4 rounded-full bg-muted flex items-center justify-center">
              <div className="size-1.5 rounded-full bg-muted-foreground" />
            </div>
          </button>
        ))}

        <button className="flex items-center gap-3 p-4 bg-[oklch(0.62_0.22_25/10%)] border border-[oklch(0.62_0.22_25/20%)] rounded-2xl mt-2">
          <div className="size-10 rounded-xl bg-[oklch(0.62_0.22_25/15%)] flex items-center justify-center flex-shrink-0">
            <LogOut className="size-4 text-[oklch(0.62_0.22_25)]" />
          </div>
          <span className="text-sm font-medium text-[oklch(0.62_0.22_25)]">Sair da conta</span>
        </button>
      </div>
    </div>
  )
}

export function AppShell() {
  const [screen, setScreen] = useState<Screen>("dashboard")

  function navigate(s: string) {
    setScreen(s as Screen)
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Status bar mock */}
      <div className="flex items-center justify-between px-6 pt-3 pb-1 flex-shrink-0">
        <span className="text-xs font-semibold text-foreground">9:41</span>
        <div className="flex items-center gap-1.5">
          <div className="flex gap-0.5 items-end">
            {[3, 5, 7, 9].map((h, i) => (
              <div key={i} className="w-1 rounded-sm bg-foreground/60" style={{ height: `${h}px` }} />
            ))}
          </div>
          <svg width="16" height="12" viewBox="0 0 16 12" fill="none" className="text-foreground/60">
            <path d="M8 2C10.5 2 12.8 3 14.5 4.7L16 3.2C13.9 1.2 11.1 0 8 0C4.9 0 2.1 1.2 0 3.2L1.5 4.7C3.2 3 5.5 2 8 2Z" fill="currentColor" />
            <path d="M8 6C9.5 6 10.9 6.6 12 7.6L13.5 6.1C12 4.8 10.1 4 8 4C5.9 4 4 4.8 2.5 6.1L4 7.6C5.1 6.6 6.5 6 8 6Z" fill="currentColor" />
            <circle cx="8" cy="11" r="1.5" fill="currentColor" />
          </svg>
          <div className="flex items-center gap-0.5">
            <div className="w-5 h-2.5 rounded-sm border border-foreground/40 flex items-center px-0.5">
              <div className="w-3 h-1.5 rounded-xs bg-foreground/70 rounded-sm" />
            </div>
          </div>
        </div>
      </div>

      {/* Screen content */}
      <div className="flex-1 overflow-hidden relative">
        {screen === "dashboard" && <Dashboard onNavigate={navigate} />}
        {screen === "tasks" && <TasksScreen onNavigate={navigate} />}
        {screen === "calendar" && <CalendarScreen />}
        {screen === "goals" && <HabitsGoalsScreen />}
        {screen === "focus" && <FocusScreen />}
        {screen === "ai" && <AIWhatsAppScreen />}
        {screen === "profile" && <ProfileScreen onNavigate={setScreen} />}
      </div>

      {/* Bottom navigation */}
      <div className="flex-shrink-0 bg-card border-t border-border px-4 pb-safe">
        <div className="flex items-center justify-around py-2">
          {navItems.map(({ id, icon: Icon, label }) => {
            const active = screen === id || (id === "goals" && screen === "focus")
            return (
              <button
                key={id}
                onClick={() => setScreen(id)}
                className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all"
              >
                <div className={cn(
                  "size-7 rounded-xl flex items-center justify-center transition-all",
                  active ? "bg-primary/20" : ""
                )}>
                  <Icon className={cn("size-4.5 transition-colors", active ? "text-primary" : "text-muted-foreground")} />
                </div>
                <span className={cn("text-xs font-medium transition-colors", active ? "text-primary" : "text-muted-foreground")}>
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

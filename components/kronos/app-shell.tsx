"use client"

import { useState } from "react"
import { useGamification } from "@/hooks/use-gamification"
import {
  Home,
  CheckSquare,
  CalendarDays,
  Target,
  User,
  Timer,
  Bot,
  LogOut,
  Settings,
  Bell,
  Award,
  MessageCircle,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { useAuth } from "@/components/providers/auth-provider"

import { SocialScreen } from "./social/social-screen"
import { Dashboard } from "./dashboard"
import { TasksScreen } from "./tasks-screen"
import { CalendarScreen } from "./calendar-screen"
import { HabitsGoalsScreen } from "./habits-goals-screen"
import { GuideScreen } from "./guide-screen"
import { FocusScreen } from "./focus-screen"
import { AIWhatsAppScreen } from "./ai-whatsapp-screen"
import { SettingsScreen } from "./settings-screen"

type Screen =
  | "dashboard"
  | "tasks"
  | "calendar"
  | "goals"
  | "achievements"
  | "habits"
  | "profile"
  | "focus"
  | "ai"
  | "settings"
  | "guide"

const navItems = [
  { id: "dashboard" as Screen, icon: Home, label: "Início" },
  { id: "tasks" as Screen, icon: CheckSquare, label: "Tarefas" },
  { id: "calendar" as Screen, icon: CalendarDays, label: "Agenda" },
  { id: "goals" as Screen, icon: Target, label: "Metas" },
  { id: "profile" as Screen, icon: User, label: "Perfil" },
]

function ProfileScreen({
  onNavigate,
}: {
  onNavigate: (s: Screen) => void
}) {
  const { user, logout } = useAuth()
  const { data: game, error, reload } = useGamification()
  const [showSocial, setShowSocial] = useState(false)

  if (showSocial) return <div className="flex h-full min-h-0 flex-col">
    <div className="flex-shrink-0 px-4 pt-3">
      <button type="button" className="mb-2 text-sm text-primary" onClick={() => setShowSocial(false)}>← Voltar ao perfil</button>
    </div>
    <div className="min-h-0 flex-1"><SocialScreen /></div>
  </div>

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      <div className="px-5 pt-5 pb-3">
        <h1 className="text-xl font-bold text-foreground">
          Perfil
        </h1>
        <p className="text-xs text-muted-foreground">
          Sua conta e configurações
        </p>
      </div>

      <div className="px-5 mb-4">
        <button type="button" onClick={() => setShowSocial(true)} className="w-full rounded-xl border border-border bg-card px-4 py-3 text-left font-medium text-foreground hover:bg-muted">
          Social <span className="block text-xs font-normal text-muted-foreground">Amigos, grupos e competições</span>
        </button>
      </div>

      {/* User card */}
      <div className="px-5 mb-4">
        <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
          <div className="size-16 rounded-2xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase() ?? "U"}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-base font-bold text-foreground break-words">
              {user?.name}
            </p>

            <p className="text-sm text-muted-foreground break-words">
              {user?.email}
            </p>

            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-muted-foreground">
                {game ? `Nível ${game.level} · ${game.title}` : "Progresso e conquistas"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {error && <button className="px-5 text-xs text-red-400 text-left" onClick={() => void reload()}>{error} · Tentar novamente</button>}
      {/* Stats */}
      <div className="px-5 mb-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              value: game?.stats.tasksCompleted ?? "—",
              label: "Tarefas",
              color: "text-[oklch(0.65_0.16_155)]",
            },
            {
              value: game?.streak.currentStreak ?? "—",
              label: "Dias streak",
              color: "text-[oklch(0.70_0.18_55)]",
            },
            {
              value: game?.totalXp ?? "—",
              label: "XP Total",
              color: "text-[oklch(0.78_0.18_85)]",
            },
          ].map(({ value, label, color }) => (
            <div
              key={label}
              className="bg-card border border-border rounded-2xl p-4 text-center"
            >
              <p className={cn("text-2xl font-bold", color)}>
                {value}
              </p>

              <p className="text-xs text-muted-foreground mt-0.5">
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Menu items */}
      <div className="px-5 flex flex-col gap-2 mb-6">
        {[
          {
            icon: Timer,
            label: "Modo Foco",
            sublabel: "Sessões Pomodoro",
            screen: "focus" as Screen,
            color: "text-[oklch(0.78_0.18_85)]",
            bg: "bg-[oklch(0.78_0.18_85/15%)]",
          },
          {
            icon: Bot,
            label: "Assistente IA",
            sublabel: "Chat e decomposição de tarefas",
            screen: "ai" as Screen,
            color: "text-primary",
            bg: "bg-primary/15",
          },
          {
            icon: MessageCircle,
            label: "WhatsApp",
            sublabel: "Integração com bot",
            screen: "ai" as Screen,
            color: "text-[oklch(0.65_0.16_155)]",
            bg: "bg-[oklch(0.65_0.16_155/15%)]",
          },
          {
            icon: Award,
            label: "Conquistas",
            sublabel: "Badges e XP",
            screen: "achievements" as Screen,
            color: "text-[oklch(0.65_0.20_300)]",
            bg: "bg-[oklch(0.65_0.20_300/15%)]",
          },
          {
            icon: Bell,
            label: "Notificações",
            sublabel: "Lembretes e alertas",
            screen: "dashboard" as Screen,
            color: "text-[oklch(0.62_0.18_230)]",
            bg: "bg-[oklch(0.62_0.18_230/15%)]",
          },
          {
            icon: CalendarDays,
            label: "Guia do Kronos",
            sublabel: "Entenda atividades e recursos",
            screen: "guide" as Screen,
            color: "text-primary",
            bg: "bg-primary/15",
          },
          {
            icon: Settings,
            label: "Configurações",
            sublabel: "Conta, tema e preferências",
            screen: "settings" as Screen,
            color: "text-muted-foreground",
            bg: "bg-muted",
          },
        ].map(({ icon: Icon, label, sublabel, screen, color, bg }) => (
          <button
            key={label}
            onClick={() => onNavigate(screen)}
            className="flex items-center gap-3 p-4 bg-card border border-border rounded-2xl hover:border-border/60 transition-all text-left"
          >
            <div
              className={cn(
                "size-10 rounded-xl flex items-center justify-center flex-shrink-0",
                bg,
              )}
            >
              <Icon className={cn("size-4", color)} />
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                {label}
              </p>

              <p className="text-xs text-muted-foreground">
                {sublabel}
              </p>
            </div>

            <div className="size-4 rounded-full bg-muted flex items-center justify-center">
              <div className="size-1.5 rounded-full bg-muted-foreground" />
            </div>
          </button>
        ))}

        {/* Logout */}
        <button
          onClick={() => void logout()}
          className="flex items-center gap-3 p-4 bg-[oklch(0.62_0.22_25/10%)] border border-[oklch(0.62_0.22_25/20%)] rounded-2xl mt-2"
        >
          <div className="size-10 rounded-xl bg-[oklch(0.62_0.22_25/15%)] flex items-center justify-center flex-shrink-0">
            <LogOut className="size-4 text-[oklch(0.62_0.22_25)]" />
          </div>

          <span className="text-sm font-medium text-[oklch(0.62_0.22_25)]">
            Sair da conta
          </span>
        </button>
      </div>
    </div>
  )
}

export function AppShell() {
  const [screen, setScreen] = useState<Screen>("dashboard")

  const [planningTaskId, setPlanningTaskId] = useState<string | null>(null)

  const [focusTaskId, setFocusTaskId] =
    useState<string | null>(null)

  function navigate(s: string, taskId?: string) {
    if (s === "focus") {
      setFocusTaskId(taskId ?? null)
    }

    if (s === "calendar") setPlanningTaskId(taskId ?? null)
    setScreen(s as Screen)
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Screen content */}
      <div className="flex-1 overflow-hidden relative">
        {screen === "dashboard" && (
          <Dashboard onNavigate={navigate} />
        )}

        {screen === "tasks" && (
          <TasksScreen onNavigate={navigate} />
        )}

        {screen === "calendar" && (
          <CalendarScreen key={planningTaskId ?? "agenda"} taskToPlan={planningTaskId} />
        )}

        {(screen === "goals" || screen === "habits" || screen === "achievements") && (
          <HabitsGoalsScreen key={screen} initialTab={screen === "achievements" ? "Conquistas" : screen === "goals" ? "Metas" : "Hábitos"} />
        )}

        {screen === "focus" && (
          <FocusScreen
            key={focusTaskId ?? "free-focus"}
            taskId={focusTaskId}
            onNavigate={navigate}
          />
        )}

        {screen === "ai" && (
          <AIWhatsAppScreen />
        )}

        {screen === "profile" && (
          <ProfileScreen onNavigate={navigate} />
        )}

        {screen === "guide" && <GuideScreen onBack={() => setScreen("profile")} />}
        {screen === "settings" && (
          <SettingsScreen
            onBack={() => setScreen("profile")}
          />
        )}
      </div>

      {/* Bottom navigation */}
      <nav aria-label="Navegação principal" className="shrink-0 border-t border-border bg-card px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around py-2">
          {navItems.map(({ id, icon: Icon, label }) => {
            const active =
              screen === id ||
              (id === "goals" && ["focus", "habits", "achievements"].includes(screen)) ||
              (id === "profile" && ["settings", "guide"].includes(screen))

            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-1.5 rounded-xl transition-all"
                aria-current={active ? "page" : undefined}
              >
                <div
                  className={cn(
                    "size-7 rounded-xl flex items-center justify-center transition-all",
                    active ? "bg-primary/20" : "",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4.5 transition-colors",
                      active
                        ? "text-primary"
                        : "text-muted-foreground",
                    )}
                  />
                </div>

                <span
                  className={cn(
                    "text-xs font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

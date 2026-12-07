"use client"

import { useEffect, useState } from "react"
import { Check, ChevronRight, Sparkles, Target, BookOpen, Briefcase, Heart, Layers } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { completeOnboarding } from "@/lib/api/onboarding";

import type {
  MainObjective,
  OrganizationChallenge,
  OrganizationStyle,
} from "@/lib/types/user";


type OnboardingProps = {
  onComplete: () => Promise<void>;
  draftKey?: string;
};

const availabilityMap: Record<string, number> = {
  "1h": 30,
  "2h": 90,
  "4h": 180,
  more: 300,
};

const steps = [
  {
    id: "welcome",
    title: "Bem-vindo ao Kronos",
    subtitle: "Domine o tempo. Conquiste seus objetivos.",
    type: "welcome",
  },
  {
    id: "goal",
    title: "Qual é o seu principal objetivo?",
    subtitle: "Vamos personalizar sua experiência.",
    type: "single",
    options: [
      { id: "study", label: "Estudar", icon: BookOpen, color: "text-[oklch(0.62_0.18_230)]", bg: "bg-[oklch(0.62_0.18_230/15%)]" },
      { id: "work", label: "Trabalhar", icon: Briefcase, color: "text-[oklch(0.65_0.22_255)]", bg: "bg-[oklch(0.65_0.22_255/15%)]" },
      { id: "health", label: "Saúde", icon: Heart, color: "text-[oklch(0.70_0.18_55)]", bg: "bg-[oklch(0.70_0.18_55/15%)]" },
      { id: "personal", label: "Vida Pessoal", icon: Layers, color: "text-[oklch(0.65_0.20_300)]", bg: "bg-[oklch(0.65_0.20_300/15%)]" },
      { id: "projects", label: "Projetos", icon: Target, color: "text-[oklch(0.65_0.16_155)]", bg: "bg-[oklch(0.65_0.16_155/15%)]" },
    ],
  },
  {
    id: "challenges",
    title: "Quais são seus maiores desafios?",
    subtitle: "Selecione quantos quiser.",
    type: "multi",
    options: [
      { id: "forget", label: "Esqueço tarefas e prazos" },
      { id: "prioritize", label: "Dificuldade em priorizar" },
      { id: "capture", label: "Preciso capturar ideias rapidamente" },
      { id: "large", label: "Tarefas grandes me travam" },
      { id: "routine", label: "Manter rotina é difícil" },
      { id: "multitask", label: "Alterno entre muitas atividades" },
    ],
  },
  {
    id: "style",
    title: "Qual é o seu estilo de organização?",
    subtitle: "Como você prefere gerenciar seu dia?",
    type: "single",
    options: [
      { id: "visual", label: "Visual e colorido", icon: Layers },
      { id: "simple", label: "Simples e direto", icon: Check },
      { id: "detailed", label: "Detalhado e estruturado", icon: Target },
    ],
  },
  {
    id: "availability",
    title: "Qual sua disponibilidade diária?",
    subtitle: "Para sugestões mais precisas.",
    type: "single",
    options: [
      { id: "1h", label: "Menos de 1 hora" },
      { id: "2h", label: "1 a 2 horas" },
      { id: "4h", label: "2 a 4 horas" },
      { id: "more", label: "Mais de 4 horas" },
    ],
  },
  {
    id: "whatsapp",
    title: "Integrar com WhatsApp?",
    subtitle: "Crie tarefas e hábitos enviando mensagens para o Kronos.",
    type: "whatsapp",
  },
  {
    id: "generating",
    title: "Configurando seu Kronos...",
    subtitle: "Estamos personalizando tudo para você.",
    type: "generating",
  },
]

type Selection = Record<string, string | string[]>

function loadDraft(key?: string): { step: number; selected: Selection } {
  const fallback = { step: 0, selected: {} }
  if (!key || typeof window === "undefined") return fallback
  try {
    const data = JSON.parse(sessionStorage.getItem(key) ?? "null")
    if (!data || !Number.isInteger(data.step) || data.step < 0 || data.step >= steps.length - 1) return fallback
    const selected: Selection = {}
    for (const step of steps) {
      const value: unknown = data.selected?.[step.id]
      if (!step.options) continue
      const valid = new Set(step.options.map(option => option.id))
      if (typeof value === "string" && valid.has(value)) selected[step.id] = value
      if (Array.isArray(value) && step.type === "multi") {
        selected[step.id] = value.filter((item): item is string => typeof item === "string" && valid.has(item))
      }
    }
    return { step: data.step, selected }
  } catch {
    return fallback
  }
}

export function Onboarding({ onComplete, draftKey }: OnboardingProps) {
  const [draft] = useState(() => loadDraft(draftKey))
  const [currentStep, setCurrentStep] = useState(draft.step)
  const [selected, setSelected] = useState<Selection>(draft.selected)

  useEffect(() => {
    if (!draftKey || currentStep >= steps.length - 1) return
    try { sessionStorage.setItem(draftKey, JSON.stringify({ step: currentStep, selected })) } catch { /* optional draft */ }
  }, [draftKey, currentStep, selected])

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = steps[currentStep]
  const progress = ((currentStep) / (steps.length - 1)) * 100

  function handleSelect(stepId: string, value: string, multi = false) {
    if (multi) {
      const current = (selected[stepId] as string[]) || []
      const exists = current.includes(value)
      setSelected((s) => ({
        ...s,
        [stepId]: exists ? current.filter((v) => v !== value) : [...current, value],
      }))
    } else {
      setSelected((s) => ({ ...s, [stepId]: value }))
    }
  }

  function isSelected(stepId: string, value: string) {
    const s = selected[stepId]
    if (Array.isArray(s)) return s.includes(value)
    return s === value
  }

async function handleNext() {
  if (generating) return;

  if (currentStep < steps.length - 2) {
    setCurrentStep((s) => s + 1);
    return;
  }

  await finish();
}

async function finish() {
  if (generating) return;
  setGenerating(true);
  setError(null);
  setCurrentStep(steps.length - 1);

  try {
    await completeOnboarding({
      mainObjective: String(
        selected.goal ?? "personal",
      ).toUpperCase() as MainObjective,

      challenges: (
        (selected.challenges as string[]) || []
      ).map(
        (challenge) =>
          challenge.toUpperCase() as OrganizationChallenge,
      ),

      organizationStyle: String(
        selected.style ?? "simple",
      ).toUpperCase() as OrganizationStyle,

      dailyAvailabilityMinutes:
        availabilityMap[String(selected.availability ?? "1h")],
    });

    await onComplete();
    try { if (draftKey) sessionStorage.removeItem(draftKey) } catch { /* optional draft */ }
  } catch (error) {
    console.error("Onboarding error:", error);

    setError(
      "Não foi possível salvar suas preferências. Tente novamente.",
    );

    setCurrentStep(steps.length - 2);
  } finally {
    setGenerating(false);
  }
}

  if (step.type === "welcome") {
    return (
      <div className="flex flex-col items-center justify-between h-full px-6 py-10 text-center">
        <div />
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="size-24 rounded-3xl bg-primary/20 flex items-center justify-center kronos-glow-blue">
              <div className="size-16 rounded-2xl bg-primary flex items-center justify-center">
                <span className="text-3xl font-bold text-primary-foreground font-mono">K</span>
              </div>
            </div>
            <div className="absolute -top-1 -right-1 size-7 rounded-full bg-[oklch(0.78_0.18_85)] flex items-center justify-center">
              <Sparkles className="size-3.5 text-background" />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold text-foreground tracking-tight text-balance">
              Bem-vindo ao <span className="text-primary">Kronos</span>
            </h1>
            <p className="text-muted-foreground text-base leading-relaxed text-balance">
              Seu copiloto de produtividade com IA. Organize tarefas, hábitos, metas e calendário em um único lugar.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full">
            {["Captura rápida de tarefas", "IA que organiza seu dia", "Gamificação e conquistas"].map((item) => (
              <div key={item} className="flex items-center gap-3 bg-card rounded-xl px-4 py-3 border border-border">
                <div className="size-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <Check className="size-3 text-primary" />
                </div>
                <span className="text-sm text-foreground">{item}</span>
              </div>
            ))}
          </div>
        </div>
        <Button className="w-full h-12 rounded-2xl text-base font-semibold" onClick={handleNext}>
          Começar agora
          <ChevronRight className="size-4" />
        </Button>
        <Button variant="ghost" className="mt-2 min-h-11" onClick={() => void finish()}>
          Usar configuração inicial
        </Button>
      </div>
    )
  }

  if (step.type === "generating") {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 gap-8 text-center">
        <div className="size-24 rounded-3xl bg-primary/20 flex items-center justify-center">
          <div className="size-16 rounded-2xl bg-primary flex items-center justify-center animate-pulse">
            <Sparkles className="size-8 text-primary-foreground" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold">
            Configurando seu Kronos...
          </h2>

          <p className="text-muted-foreground text-sm">
            Salvando suas preferências e preparando suas categorias.
          </p>
        </div>

        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (step.type === "whatsapp") {
    return (
      <div className="flex flex-col h-full px-6 py-6 gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-1 flex-1 rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <Progress value={progress} className="h-1 mb-2" />
          <h2 className="text-xl font-bold text-foreground text-balance">{step.title}</h2>
          <p className="text-sm text-muted-foreground">{step.subtitle}</p>
        </div>

        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-card rounded-2xl p-5 border border-border flex flex-col gap-4">
            <div className="size-14 rounded-2xl bg-[oklch(0.65_0.16_155/20%)] flex items-center justify-center">
              <span className="text-2xl font-bold text-[oklch(0.65_0.16_155)]">W</span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-foreground">Kronos no WhatsApp</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Envie mensagens como{" "}
                <span className="text-foreground font-medium">&ldquo;Lembrar de estudar amanhã às 8h&rdquo;</span>{" "}
                e o Kronos criará a tarefa automaticamente.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {[
                "Criar tarefas por mensagem",
                "Registrar hábitos",
                "Agendar eventos",
                "Marcar tarefas como concluídas",
              ].map((f) => (
                <div key={f} className="flex items-center gap-2">
                  <Check className="size-3.5 text-[oklch(0.65_0.16_155)] flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{f}</span>
                </div>
              ))}
              {error && (
              <p className="text-sm text-red-500 text-center">
                {error}
              </p>
            )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              className="w-full h-12 rounded-2xl text-base font-semibold"
              onClick={handleNext}
              disabled={generating}
            >
              Concluir configuração
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full px-6 py-6 gap-5">
      <div className="flex flex-col gap-2">
        <Progress value={progress} className="h-1" />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Passo {currentStep} de {steps.length - 2}</span>
          <Badge variant="secondary" className="text-xs rounded-full px-2 py-0.5">
            {Math.round(progress)}%
          </Badge>
        </div>
        <h2 className="text-xl font-bold text-foreground text-balance mt-2">{step.title}</h2>
        <p className="text-sm text-muted-foreground">{step.subtitle}</p>
      </div>

      <div className="flex-1 flex flex-col gap-3 overflow-y-auto scrollbar-hide">
        {step.options?.map((opt) => {
          const Icon = (opt as { icon?: React.ComponentType<{ className?: string }> }).icon
          const isMulti = step.type === "multi"
          const sel = isSelected(step.id, opt.id)
          return (
            <button
              key={opt.id}
              onClick={() => handleSelect(step.id, opt.id, isMulti)}
              className={cn(
                "flex items-center gap-4 p-4 rounded-2xl border transition-all text-left w-full",
                sel
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card hover:border-border/60 hover:bg-card/80"
              )}
            >
              {Icon && (
                <div className={cn(
                  "size-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  (opt as { bg?: string }).bg || "bg-muted"
                )}>
                  <Icon className={cn("size-5", (opt as { color?: string }).color || "text-muted-foreground")} />
                </div>
              )}
              <span className={cn("font-medium text-sm", sel ? "text-foreground" : "text-muted-foreground")}>
                {opt.label}
              </span>
              {sel && (
                <div className="ml-auto size-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <Check className="size-3 text-primary-foreground" />
                </div>
              )}
            </button>
          )
        })}
      </div>

      <Button
        className="w-full h-12 rounded-2xl text-base font-semibold"
        onClick={handleNext}
        disabled={
          step.type === "single" && !selected[step.id]
        }
      >
        Continuar
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )
}

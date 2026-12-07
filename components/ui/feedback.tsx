import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Feedback({ tone = "info", children }: { tone?: "info" | "success" | "warning" | "error"; children: ReactNode }) {
  return <div role={tone === "error" ? "alert" : "status"} className={cn(
    "rounded-xl border px-3 py-2 text-sm",
    tone === "error" ? "border-destructive/40 bg-destructive/10 text-foreground"
      : tone === "warning" ? "border-amber-400/40 bg-amber-400/10 text-foreground"
      : tone === "success" ? "border-primary/40 bg-primary/10 text-foreground"
      : "border-border bg-muted text-foreground",
  )}>{children}</div>
}

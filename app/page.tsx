"use client"

import { useAuth } from "@/components/providers/auth-provider";
import { Onboarding } from "@/components/kronos/onboarding"
import { AppShell } from "@/components/kronos/app-shell"

export default function KronosApp() {
const { user, refreshUser } = useAuth();
const onboardingDone = Boolean(user?.onboardedAt);

  return (
    <main className="min-h-screen bg-[oklch(0.08_0.015_262)] flex items-center justify-center p-4">
      {/* Mobile frame */}
      <div
        className="relative bg-background rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10"
        style={{
          width: "min(390px, 100%)",
          height: "min(844px, 100vh - 2rem)",
        }}
      >
        {!onboardingDone ? (
          <div className="h-full flex flex-col">
            {/* Notch */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-28 h-7 bg-black rounded-full" />
            </div>
            <Onboarding onComplete={refreshUser} />
          </div>
        ) : (
          <AppShell />
        )}
      </div>

      {/* Background ambient glow */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 20% 50%, oklch(0.65 0.22 255 / 6%) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, oklch(0.65 0.20 300 / 5%) 0%, transparent 60%)",
        }}
      />
    </main>
  )
}

"use client"

import { useAuth } from "@/components/providers/auth-provider";
import { Onboarding } from "@/components/kronos/onboarding"
import { AppShell } from "@/components/kronos/app-shell"

export default function KronosApp() {
const { user, refreshUser } = useAuth();
const onboardingDone = Boolean(user?.onboardedAt);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background sm:p-4">
      <div className="relative h-dvh w-full overflow-hidden bg-background sm:h-[calc(100dvh-2rem)] sm:max-w-5xl sm:rounded-2xl sm:border sm:border-border sm:shadow-xl">
        {!onboardingDone ? (
          <div className="mx-auto flex h-full w-full max-w-lg flex-col overflow-y-auto">
            <Onboarding key={user?.id} onComplete={refreshUser} draftKey={user ? `kronos-onboarding:${user.id}` : undefined} />
          </div>
        ) : (
          <AppShell />
        )}
      </div>

    </main>
  )
}

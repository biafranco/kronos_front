"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/providers/auth-provider"
import { FriendsPanel } from "./friends-panel"
import { GroupsPanel } from "./groups-panel"
import { CompetitionsPanel } from "./competitions-panel"

const tabs = { friends: "Amigos", groups: "Grupos", competitions: "Competições" }

export function SocialScreen() {
  const { user } = useAuth()
  const [tab, setTab] = useState<keyof typeof tabs>("friends")

  return <div className="flex h-full min-h-0 flex-col overflow-y-auto px-4 pb-5 pt-4">
    <h1 className="mb-3 text-xl font-bold">Social</h1>
    <nav aria-label="Seções sociais" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
      {(Object.entries(tabs) as [keyof typeof tabs, string][]).map(([id, name]) =>
        <Button type="button" key={id} variant={tab === id ? "secondary" : "ghost"}
          className="min-h-10 px-1 text-xs" aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</Button>
      )}
    </nav>
    {tab === "friends" && <FriendsPanel />}
    {tab === "groups" && <GroupsPanel userId={user?.id ?? ""} />}
    {tab === "competitions" && <CompetitionsPanel timezone={user?.timezone ?? "America/Sao_Paulo"} toGroups={() => setTab("groups")} />}
  </div>
}

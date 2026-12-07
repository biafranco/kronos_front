"use client"

import { Menu } from "@base-ui/react/menu"
import { Ellipsis } from "lucide-react"
import { Button } from "./button"

type Action = { label: string; run: () => void; destructive?: boolean }

export function ContextActions({ label, actions, disabled }: {
  label: string; actions: Action[]; disabled?: boolean
}) {
  return <Menu.Root>
    <Menu.Trigger render={<Button type="button" variant="ghost" className="size-11" aria-label={label} disabled={disabled} />}>
      <Ellipsis aria-hidden="true" />
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner sideOffset={6} align="end" className="z-50">
        <Menu.Popup className="min-w-36 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
          {actions.map(action => <Menu.Item key={action.label} onClick={action.run}
            className={`flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm data-highlighted:bg-muted ${action.destructive ? "text-destructive" : ""}`}>
            {action.label}
          </Menu.Item>)}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
}

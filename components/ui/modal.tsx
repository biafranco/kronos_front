"use client"

import { useEffect, useId, useRef, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "./button"

export function Modal({ title, onClose, busy = false, children }: {
  title: string; onClose: () => void; busy?: boolean; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement
    if (!element) return
    element.showModal()
    return () => {
      element.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  return <dialog ref={dialog} aria-labelledby={titleId}
    className="fixed inset-x-0 bottom-0 top-auto mx-auto my-0 max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-border bg-background p-4 text-foreground backdrop:bg-black/60 sm:inset-0 sm:my-auto sm:rounded-2xl"
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <header className="mb-4 flex items-center justify-between gap-3">
      <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
      <Button type="button" variant="ghost" className="size-11" aria-label="Fechar" disabled={busy} onClick={onClose}><X /></Button>
    </header>
    {children}
  </dialog>
}

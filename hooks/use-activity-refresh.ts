"use client"

import { useEffect } from "react"

const activityChanged = "kronos:activity-changed"

export function notifyActivityChanged() {
  window.dispatchEvent(new Event(activityChanged))
}

export function useActivityRefresh(refresh: () => void) {
  useEffect(() => {
    window.addEventListener(activityChanged, refresh)
    return () => window.removeEventListener(activityChanged, refresh)
  }, [refresh])
}

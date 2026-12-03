"use client"

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react"

import { gamificationApi } from "@/lib/api/gamification"
import type { GamificationOverview } from "@/lib/types/gamification"

export function useGamification(enabled = true) {
  const [data, setData] =
    useState<GamificationOverview | null>(null)

  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)

  const requestId = useRef(0)

  const reload = useCallback(async () => {
    if (!enabled) return

    const id = ++requestId.current

    setLoading(true)
    setError(null)

    try {
      const result = await gamificationApi.overview()

      if (id === requestId.current) {
        setData(result)
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar gamificação."
        )
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false)
      }
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    const timer = setTimeout(reload, 0)
    return () => {
      clearTimeout(timer)
      requestId.current += 1
    }
  }, [enabled, reload])

  return {
    data,
    loading,
    error,
    reload,
  }
}
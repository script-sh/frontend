import { useEffect, useState } from 'react'
import type { ApiError } from '@/shared/lib/http/api-error'

export function useCooldown(error: ApiError | null): number {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (error === null || error.code !== 'assistant_rate_limited') {
      setLeft(0)
      return undefined
    }
    const total = error.retryAfterSeconds ?? 1
    const end = Date.now() + total * 1000
    setLeft(total)
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [error])
  return left
}

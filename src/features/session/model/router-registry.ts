'use client'

import { useEffect } from 'react'
import { useRouter } from '@/shared/i18n/navigation'

type SessionRouter = ReturnType<typeof useRouter>

let activeRouter: SessionRouter | null = null

export function useRegisterSessionRouter(): void {
  const router = useRouter()

  useEffect(() => {
    activeRouter = router
  }, [router])
}

export function getSessionRouter(): SessionRouter | null {
  return activeRouter
}

export function __resetSessionRouterForTests(): void {
  activeRouter = null
}

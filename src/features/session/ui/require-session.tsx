'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { routes } from '@/shared/config/routes'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { safeNext } from '@/shared/lib/safe-next'
import { useSession } from '../model/use-session'
import { SessionSkeleton } from './session-skeleton'

export function RequireSession(props: { children: ReactNode }): ReactNode {
  const session = useSession()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (session.status === 'anonymous') {
      const next = safeNext(`${pathname}${window.location.search}`)
      router.replace(routes.login(next ? { next } : undefined))
    }
  }, [session.status, pathname, router])

  if (session.status === 'authenticated') {
    return props.children
  }

  return <SessionSkeleton />
}

'use client'

import { type ReactNode, useEffect } from 'react'
import { offerConnect, useOnboarding } from '@/features/onboarding'
import { routes } from '@/shared/config/routes'
import { usePathname, useRouter } from '@/shared/i18n/navigation'

export function FirstServerOffer({
  userId,
  machines,
}: {
  userId: number | null
  machines: boolean | undefined
}): ReactNode {
  const state = useOnboarding(userId)
  const pathname = usePathname()
  const router = useRouter()
  const due = userId !== null && state !== null && state.connect === null

  useEffect(() => {
    if (!due || userId === null || pathname !== routes.home() || machines === undefined) return
    if (offerConnect(userId) && !machines) router.replace(routes.connect())
  }, [due, userId, pathname, machines, router])

  return null
}

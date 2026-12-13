'use client'

import { type ReactNode, useEffect } from 'react'
import { offerConnect, useOnboarding, welcomeDue } from '@/features/onboarding'
import { useSession } from '@/features/session'
import { useCurrentWorkspace } from '@/features/workspaces'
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
  const session = useSession()
  const { workspaces } = useCurrentWorkspace()
  const pathname = usePathname()
  const router = useRouter()
  const due = userId !== null && state !== null && state.connect === null
  const intent = session.user?.onboarding_intent
  const hasSharedWorkspace = workspaces?.some((workspace) => workspace.kind !== 'personal')

  useEffect(() => {
    if (!due || userId === null || pathname !== routes.home() || machines === undefined) return
    if (intent === null && workspaces === undefined) return
    if (welcomeDue(intent, hasSharedWorkspace === true)) {
      router.replace(routes.welcome())
      return
    }
    if (offerConnect(userId) && !machines) router.replace(routes.connect())
  }, [due, userId, pathname, machines, workspaces, intent, hasSharedWorkspace, router])

  return null
}

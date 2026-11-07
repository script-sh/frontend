'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Badge, type BadgeProps } from '@/shared/ui/badge'
import type { RequestState, RolloutState } from '../api/change-requests'

const REQUEST_TONE: Record<RequestState, NonNullable<BadgeProps['tone']>> = {
  pending: 'attention',
  approved: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
  superseded: 'neutral',
}

const ROLLOUT_TONE: Record<RolloutState, NonNullable<BadgeProps['tone']>> = {
  none: 'neutral',
  waiting: 'accent',
  dispatched: 'success',
  cancelled: 'neutral',
  failed: 'danger',
}

export function RequestStateBadge({ state }: { state: RequestState }): ReactNode {
  const t = useTranslations('changeRequests.states')
  return <Badge tone={REQUEST_TONE[state]}>{t(state)}</Badge>
}

export function RolloutStateBadge({ state }: { state: RolloutState }): ReactNode {
  const t = useTranslations('changeRequests.rollout')
  return <Badge tone={ROLLOUT_TONE[state]}>{t(state)}</Badge>
}

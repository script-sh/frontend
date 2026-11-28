'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { CardPanel, CardUnavailable } from '@/shared/ui/card-panel'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbookQueryOptions, statsQueryOptions } from '../model/queries'
import { Indicators } from './playbook-indicators'

const DEFAULT_DAYS = 30

export function PlaybookStatsCard({
  playbookId,
  days,
}: {
  playbookId: string
  days: number | null
}): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  const playbook = useQuery(playbookQueryOptions(playbookId))
  const stats = useQuery(statsQueryOptions(playbookId, days ?? DEFAULT_DAYS))
  const error = playbook.error ?? stats.error
  if (error !== null) return <CardUnavailable error={error} />
  if (playbook.data === undefined) return <Skeleton height={120} radius="medium" />
  return (
    <CardPanel
      title={
        <Link href={routes.playbook(playbookId)} variant="plain">
          {t('cardTitle', { title: playbook.data.title })}
        </Link>
      }
    >
      <Indicators playbookId={playbookId} days={days ?? DEFAULT_DAYS} compact />
    </CardPanel>
  )
}

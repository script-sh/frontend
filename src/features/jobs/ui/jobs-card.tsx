'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { CardUnavailable } from '@/shared/ui/card-panel'
import { Link } from '@/shared/ui/link'
import { type JobSource, useJobs } from '../model/use-jobs'
import { JobList } from './job-list'

const CARD_LIMIT = 5

export function JobsCard({
  source,
  workspaceId,
  title,
  seeAll,
}: {
  source: JobSource
  workspaceId: string
  title: string
  seeAll: Href | null
}): ReactNode {
  const t = useTranslations('jobs.card')
  const query = useJobs(source, CARD_LIMIT)
  if (query.error !== null) return <CardUnavailable error={query.error} />
  const hidden = query.data === undefined ? 0 : query.data.total - query.data.items.length
  const overflow =
    hidden <= 0 ? null : seeAll === null ? (
      <span className="text-body-small text-fg-muted">{t('more', { count: hidden })}</span>
    ) : (
      <Link href={seeAll} className="text-body-small">
        {t('seeAll')}
      </Link>
    )
  return (
    <JobList
      source={source}
      workspaceId={workspaceId}
      title={
        seeAll === null ? (
          title
        ) : (
          <Link href={seeAll} variant="plain">
            {title}
          </Link>
        )
      }
      limit={CARD_LIMIT}
      actions={overflow}
      show={'machineId' in source ? 'version' : 'machine'}
    />
  )
}

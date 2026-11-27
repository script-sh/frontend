'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CompactChanges, StepCounts, VersionChanges } from '@/features/playbooks'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { Badge } from '@/shared/ui/badge'
import { CardPanel, CardUnavailable } from '@/shared/ui/card-panel'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import type { ChangeRequestDetail } from '../api/change-requests'
import { canDecideInCard, changesOf, exceedsInlineDiff } from '../model/request-view'
import { useChangeRequest } from '../model/use-change-requests'
import {
  Changes,
  Decision,
  Machines,
  Outcome,
  ProvenanceBanner,
  Rationale,
  RequestJobs,
} from './request-detail'
import { RequestStateBadge } from './state-badges'

function CardBody({
  detail,
  compact,
}: {
  detail: ChangeRequestDetail
  compact: boolean
}): ReactNode {
  const t = useTranslations('changeRequests.card')
  const root = useTranslations()
  const role = useWorkspaceRole(detail.workspace_id)
  const manages = role !== null && allows(role, 'manage')
  const over = exceedsInlineDiff(detail)
  const title =
    detail.kind === 'create' ? (detail.title ?? detail.playbook_title) : detail.playbook_title

  return (
    <article className="flex flex-col gap-3 text-body-medium">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 break-words text-title-small">
            {detail.playbook_id === null ? (
              title
            ) : (
              <Link href={routes.playbook(detail.playbook_id)} variant="plain">
                {title}
              </Link>
            )}
          </span>
          {detail.kind === 'create' ? (
            <Badge tone="accent">{root('changeRequests.list.newPlaybook')}</Badge>
          ) : null}
          <RequestStateBadge state={detail.state} />
        </div>
        <p className="m-0 text-body-small text-fg-muted">
          {t('askedBy', { name: detail.operator.name })}
          {detail.state === 'pending' ? ` · ${t('passedChecks')}` : ''}
        </p>
      </header>
      <ProvenanceBanner detail={detail} />
      <Rationale text={detail.rationale} />
      {over ? (
        <section className="flex flex-col gap-2">
          <StepCounts diff={changesOf(detail)} />
          <p className="m-0 text-body-small text-fg-muted">{t('tooLong')}</p>
        </section>
      ) : compact ? (
        <CompactChanges diff={changesOf(detail)} />
      ) : (
        <Changes detail={detail} />
      )}
      <Machines detail={detail} />
      {canDecideInCard(manages, detail) ? (
        <Decision detail={detail} />
      ) : detail.state === 'pending' ? (
        <Flash tone="info">{root('changeRequests.detail.waitingAdmin')}</Flash>
      ) : null}
      <Outcome detail={detail} />
      <div>
        <Link href={routes.request(detail.id)}>{t('openRequest')}</Link>
      </div>
    </article>
  )
}

export function ChangeRequestCard({
  id,
  compact = false,
}: {
  id: string
  compact?: boolean
}): ReactNode {
  const t = useTranslations('changeRequests.card')
  const request = useChangeRequest(id, false)
  if (request.data !== undefined) return <CardBody detail={request.data} compact={compact} />
  if (request.error !== null)
    return <p className="m-0 text-body-small text-fg-muted">{t('unavailable')}</p>
  return <Skeleton height={120} radius="medium" />
}

const CARD_JOBS_LIMIT = 10
const COMPACT_STEP_LIMIT = 10

function titleOf(detail: ChangeRequestDetail): string {
  return detail.kind === 'create' ? (detail.title ?? detail.playbook_title) : detail.playbook_title
}

export function ChangeRequestDiffCard({
  id,
  compact = false,
}: {
  id: string
  compact?: boolean
}): ReactNode {
  const t = useTranslations('changeRequests.card')
  const request = useChangeRequest(id, false)
  if (request.error !== null) return <CardUnavailable error={request.error} />
  if (request.data === undefined) return <Skeleton height={120} radius="medium" />
  const detail = request.data
  const diff = changesOf(detail)
  return (
    <CardPanel
      title={
        <Link href={routes.request(detail.id)} variant="plain">
          {t('diffTitle', { title: titleOf(detail) })}
        </Link>
      }
    >
      {exceedsInlineDiff(detail) ? (
        <>
          <StepCounts diff={diff} />
          <p className="m-0 text-body-small text-fg-muted">{t('tooLong')}</p>
        </>
      ) : compact ? (
        <CompactChanges diff={diff} limit={COMPACT_STEP_LIMIT} />
      ) : (
        <VersionChanges diff={diff} />
      )}
      <div>
        <Link href={routes.request(detail.id)}>{t('openRequest')}</Link>
      </div>
    </CardPanel>
  )
}

export function ChangeRequestJobsCard({ id }: { id: string }): ReactNode {
  const t = useTranslations('changeRequests.card')
  const jobsCopy = useTranslations('jobs.list')
  const request = useChangeRequest(id, false)
  if (request.error !== null) return <CardUnavailable error={request.error} />
  if (request.data === undefined) return <Skeleton height={120} radius="medium" />
  const detail = request.data
  const shown = detail.jobs.slice(0, CARD_JOBS_LIMIT)
  return (
    <CardPanel
      title={
        <Link href={routes.request(detail.id)} variant="plain">
          {t('jobsTitle', { title: titleOf(detail) })}
        </Link>
      }
    >
      {shown.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{jobsCopy('empty')}</p>
      ) : (
        <RequestJobs jobs={shown} />
      )}
      {detail.jobs.length > shown.length ? (
        <p className="m-0 text-body-small text-fg-muted">
          {t('moreJobs', { count: detail.jobs.length - shown.length })}
        </p>
      ) : null}
      <div>
        <Link href={routes.request(detail.id)}>{t('openRequest')}</Link>
      </div>
    </CardPanel>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { describeStep } from '@/features/playbooks'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import type { ChangeRequestDetail } from '../api/change-requests'
import { canDecideInCard, changesOf, exceedsInlineDiff } from '../model/request-view'
import { useChangeRequest } from '../model/use-change-requests'
import { Changes, Decision, Machines, Outcome, Rationale } from './request-detail'
import { RequestStateBadge } from './state-badges'

const COMPACT_LINE = 'flex items-baseline gap-2 font-mono text-body-small'

function StepCounts({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const compare = useTranslations('playbooks.versions.compare')
  const diff = changesOf(detail)
  return (
    <p className="m-0 flex flex-wrap gap-x-3 text-body-medium">
      <span className="text-fg-success">{compare('added', { count: diff.added })}</span>
      <span className="text-fg-danger">{compare('removed', { count: diff.removed })}</span>
    </p>
  )
}

function CompactChanges({ detail }: { detail: ChangeRequestDetail }): ReactNode {
  const t = useTranslations('changeRequests.card')
  const diff = changesOf(detail)
  const changed = diff.steps.filter((change) => change.kind !== 'kept')
  return (
    <section className="flex flex-col gap-2">
      <StepCounts detail={detail} />
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {changed.map((change) => (
          <li
            key={`${change.kind}:${'baseIndex' in change ? change.baseIndex : ''}:${'headIndex' in change ? change.headIndex : ''}`}
            className={cn(
              COMPACT_LINE,
              change.kind === 'added' ? 'text-fg-success' : 'text-fg-danger',
            )}
          >
            <span aria-hidden="true">{change.kind === 'added' ? '+' : '−'}</span>
            <span className="min-w-0 truncate text-fg-default">
              {change.step.payload.module} · {describeStep(change.step)}
            </span>
          </li>
        ))}
      </ul>
      {changed.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('noStepChanges')}</p>
      ) : null}
    </section>
  )
}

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
      <Rationale text={detail.rationale} />
      {over ? (
        <section className="flex flex-col gap-2">
          <StepCounts detail={detail} />
          <p className="m-0 text-body-small text-fg-muted">{t('tooLong')}</p>
        </section>
      ) : compact ? (
        <CompactChanges detail={detail} />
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

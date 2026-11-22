'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { CardRenderer, CardValue } from '@/features/assistant'
import {
  ChangeRequestDiffCard,
  ChangeRequestJobsCard,
  DIFF_SUMMARY_OVER,
} from '@/features/change-requests'
import {
  LabelChips,
  type MachineSummary,
  OnlineDot,
  useMachinesByIds,
  useMachinesBySelector,
} from '@/features/fleet'
import { JobsCard } from '@/features/jobs'
import {
  CompactChanges,
  diffParts,
  PlaybookStatsCard,
  playbookQueryOptions,
  StepCounts,
  useTargetsLabel,
  VersionChanges,
  versionQueryOptions,
} from '@/features/playbooks'
import { routes } from '@/shared/config/routes'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { CardPanel, CardUnavailable } from '@/shared/ui/card-panel'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'

const CARD_ROWS = 10

function Loading(): ReactNode {
  return <Skeleton height={96} radius="medium" />
}

function MachineRow({ machine }: { machine: MachineSummary }): ReactNode {
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <OnlineDot online={machine.online} revoked={machine.revoked_at !== null} />
      <Link href={routes.fleetMachine(machine.id)} className="text-body-small">
        {machine.name}
      </Link>
      <LabelChips labels={machine.labels} />
    </li>
  )
}

function MachinesByIdsCard({
  workspaceId,
  ids,
}: {
  workspaceId: string
  ids: readonly string[]
}): ReactNode {
  const t = useTranslations('assistant.cards')
  const shown = ids.slice(0, CARD_ROWS)
  const lookup = useMachinesByIds(workspaceId, shown)
  if (lookup.error !== null) return <CardUnavailable error={lookup.error} />
  if (lookup.data === undefined) return <Loading />
  const { found } = lookup.data
  return (
    <CardPanel title={t('machinesCount', { count: ids.length })}>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {shown.map((id) => {
          const machine = found.get(id)
          return machine === undefined ? (
            <li key={id} className="text-body-small text-fg-muted">
              {t('notEnrolled')}
            </li>
          ) : (
            <MachineRow key={id} machine={machine} />
          )
        })}
      </ul>
      {ids.length > shown.length ? (
        <p className="m-0 text-body-small text-fg-muted">
          {t('moreMachines', { count: ids.length - shown.length })}
        </p>
      ) : null}
    </CardPanel>
  )
}

function MachinesBySelectorCard({
  workspaceId,
  selector,
}: {
  workspaceId: string
  selector: string
}): ReactNode {
  const t = useTranslations('assistant.cards')
  const query = useMachinesBySelector(workspaceId, selector, CARD_ROWS)
  if (query.error !== null) return <CardUnavailable error={query.error} />
  if (query.data === undefined) return <Loading />
  const { items, total } = query.data
  return (
    <CardPanel
      title={
        <Link href={routes.fleet({ selector })} variant="plain">
          {t('machinesCount', { count: total })}
        </Link>
      }
    >
      <code className="w-fit max-w-full break-all rounded-medium bg-neutral-muted px-1.5 py-0.5 font-mono text-body-small">
        {selector}
      </code>
      {items.length === 0 ? null : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {items.map((machine) => (
            <MachineRow key={machine.id} machine={machine} />
          ))}
        </ul>
      )}
      <div>
        <Link href={routes.fleet({ selector })}>{t('seeAllOnFleet')}</Link>
      </div>
    </CardPanel>
  )
}

function PlaybookCard({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('assistant.cards')
  const labelTargets = useTargetsLabel()
  const query = useQuery(playbookQueryOptions(playbookId))
  if (query.error !== null) return <CardUnavailable error={query.error} />
  if (query.data === undefined) return <Loading />
  const playbook = query.data
  return (
    <CardPanel
      title={
        <Link href={routes.playbook(playbook.id)} variant="plain">
          {playbook.title}
        </Link>
      }
    >
      <p className="m-0 text-body-small text-fg-muted">
        {t('currentVersion', { number: playbook.current_version.version_number })} ·{' '}
        {labelTargets(playbook.current_version.targets)}
      </p>
      {playbook.tags.length === 0 ? null : (
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
          {playbook.tags.slice(0, CARD_ROWS).map((tag) => (
            <li key={tag}>
              <Badge>{tag}</Badge>
            </li>
          ))}
        </ul>
      )}
    </CardPanel>
  )
}

function VersionCard({ versionId }: { versionId: string }): ReactNode {
  const t = useTranslations('assistant.cards')
  const locale = useLocale()
  const version = useQuery(versionQueryOptions(versionId))
  const playbookId = version.data?.playbook_id
  const playbook = useQuery({
    ...playbookQueryOptions(playbookId ?? ''),
    enabled: playbookId !== undefined,
  })
  if (version.error !== null) return <CardUnavailable error={version.error} />
  if (version.data === undefined) return <Loading />
  const value = version.data
  const number = value.version_number
  const label =
    playbook.data === undefined
      ? t('versionNumber', { number })
      : t('versionTitle', { title: playbook.data.title, number })
  return (
    <CardPanel
      title={
        <Link href={routes.playbookVersion(value.playbook_id, value.id)} variant="plain">
          {label}
        </Link>
      }
      badges={value.revoked_at === null ? null : <Badge tone="danger">{t('revoked')}</Badge>}
    >
      <p className="m-0 text-body-small text-fg-muted">
        {t('stepCount', { count: value.steps.length })} ·{' '}
        {t('created', { when: formatRelative(value.created_at, locale) })}
      </p>
    </CardPanel>
  )
}

function VersionsDiffCard({
  baseVersionId,
  headVersionId,
  compact,
}: {
  baseVersionId: string
  headVersionId: string
  compact: boolean
}): ReactNode {
  const t = useTranslations('assistant.cards')
  const base = useQuery(versionQueryOptions(baseVersionId))
  const head = useQuery(versionQueryOptions(headVersionId))
  const error = base.error ?? head.error
  if (error !== null) return <CardUnavailable error={error} />
  if (base.data === undefined || head.data === undefined) return <Loading />
  const diff = diffParts(base.data, head.data)
  const sameBook = base.data.playbook_id === head.data.playbook_id
  const compare = sameBook
    ? routes.playbookCompare(head.data.playbook_id, { base: base.data.id, head: head.data.id })
    : null
  const label = t('versionsDiffTitle', {
    base: base.data.version_number,
    head: head.data.version_number,
  })
  const over = Math.max(base.data.steps.length, head.data.steps.length) > DIFF_SUMMARY_OVER
  return (
    <CardPanel
      title={
        compare === null ? (
          label
        ) : (
          <Link href={compare} variant="plain">
            {label}
          </Link>
        )
      }
    >
      {over ? (
        <>
          <StepCounts diff={diff} />
          <p className="m-0 text-body-small text-fg-muted">{t('tooLong')}</p>
        </>
      ) : compact ? (
        <CompactChanges diff={diff} limit={CARD_ROWS} />
      ) : (
        <VersionChanges diff={diff} />
      )}
      {compare === null ? null : (
        <div>
          <Link href={compare}>{t('openCompare')}</Link>
        </div>
      )}
    </CardPanel>
  )
}

export const renderCard: CardRenderer = (value: CardValue, { workspaceId, compact }) => {
  switch (value.card) {
    case 'machines':
      return 'selector' in value ? (
        <MachinesBySelectorCard workspaceId={workspaceId} selector={value.selector} />
      ) : (
        <MachinesByIdsCard workspaceId={workspaceId} ids={value.machineIds} />
      )
    case 'playbook':
      return <PlaybookCard playbookId={value.playbookId} />
    case 'version':
      return <VersionCard versionId={value.versionId} />
    case 'diff':
      return 'changeRequestId' in value ? (
        <ChangeRequestDiffCard id={value.changeRequestId} compact={compact} />
      ) : (
        <VersionsDiffCard
          baseVersionId={value.baseVersionId}
          headVersionId={value.headVersionId}
          compact={compact}
        />
      )
    case 'stats':
      return <PlaybookStatsCard playbookId={value.playbookId} days={value.days} />
    case 'jobs':
      return <JobsRenderer value={value} workspaceId={workspaceId} />
    case 'change_request':
      return null
  }
}

function JobsRenderer({
  value,
  workspaceId,
}: {
  value: Extract<CardValue, { card: 'jobs' }>
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant.cards')
  if ('machineId' in value) {
    return (
      <JobsCard
        source={{ machineId: value.machineId }}
        workspaceId={workspaceId}
        title={t('jobsOfMachine')}
        seeAll={routes.fleetMachine(value.machineId, { tab: 'jobs' })}
      />
    )
  }
  if ('playbookId' in value) {
    return (
      <JobsCard
        source={{ playbookId: value.playbookId }}
        workspaceId={workspaceId}
        title={t('jobsOfPlaybook')}
        seeAll={routes.playbookActivity(value.playbookId)}
      />
    )
  }
  if ('changeRequestId' in value) return <ChangeRequestJobsCard id={value.changeRequestId} />
  return (
    <JobsCard
      source={{ jobIds: value.jobIds }}
      workspaceId={workspaceId}
      title={t('jobsTitle')}
      seeAll={null}
    />
  )
}

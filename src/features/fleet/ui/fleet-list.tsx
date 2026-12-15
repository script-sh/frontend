'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useOpenAlerts } from '@/features/alerts'
import { HealthSummaryStrip } from '@/features/health'
import { MetricSparkline, useSparklines } from '@/features/metrics'
import { RecommendationSummaryStrip } from '@/features/recommendations'
import { allows, useCurrentWorkspace, type Workspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconClose } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import type { MachineSummary } from '../api/fleet'
import {
  FLEET_PAGE_SIZE,
  type FleetFilter,
  type FleetStatus,
  fleetQuery,
  parseFleetFilter,
} from '../model/fleet-filter'
import { playbookSummary } from '../model/playbook-summary'
import { useFilterPlaybook, useMachines } from '../model/use-fleet'
import { LabelChips, OnlineDot } from './machine-bits'

const SEARCH_DELAY_MS = 300

function EnrolAction({ workspace }: { workspace: Workspace | undefined }): ReactNode {
  const t = useTranslations('fleet')
  if (workspace === undefined) return null
  if (allows(workspace.role, 'manage')) {
    return (
      <div className="mt-2 flex items-center gap-2">
        <Link href={routes.connect()} variant="plain" tabIndex={-1}>
          <Button variant="primary">{t('emptyConnect')}</Button>
        </Link>
        {workspace.kind === 'team' ? (
          <Link
            href={routes.workspace(workspace.id, { tab: 'machines' })}
            variant="plain"
            tabIndex={-1}
          >
            <Button>{t('emptyAction')}</Button>
          </Link>
        ) : null}
      </div>
    )
  }
  return <p className="m-0 text-body-small text-fg-muted">{t('emptyWho')}</p>
}

const CHIP =
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-body-small transition-colors duration-[var(--duration-fast)]'

function chipClass(active: boolean): string {
  return cn(
    CHIP,
    active
      ? 'border-[var(--borderColor-accent-emphasis)] bg-accent-muted text-fg-accent'
      : 'border-border-default bg-default text-fg-muted hover:text-fg-default',
  )
}

function useDebouncedField(
  initial: string | undefined,
  push: (value: string | undefined) => void,
): [string, (value: string) => void] {
  const [typed, setTyped] = useState(initial ?? '')
  const pushed = useRef(initial)
  useEffect(() => {
    const next = typed.trim().length === 0 ? undefined : typed.trim()
    if (next === pushed.current) return
    const timer = setTimeout(() => {
      pushed.current = next
      push(next)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [typed, push])
  return [typed, setTyped]
}

function Filters({ filter }: { filter: FleetFilter }): ReactNode {
  const t = useTranslations('fleet')
  const router = useRouter()
  const [q, setQ] = useDebouncedField(filter.q, (value) =>
    router.replace(routes.fleet(fleetQuery(filter, { q: value }))),
  )
  const [selector, setSelector] = useDebouncedField(filter.selector, (value) =>
    router.replace(routes.fleet(fleetQuery(filter, { selector: value }))),
  )
  const statuses: (FleetStatus | undefined)[] = [undefined, 'online', 'offline', 'revoked']

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          size="medium"
          type="search"
          value={q}
          aria-label={t('search')}
          placeholder={t('search')}
          maxLength={100}
          onChange={(event) => setQ(event.target.value)}
        />
        <Input
          size="medium"
          monospace
          value={selector}
          aria-label={t('selector')}
          placeholder={t('selectorPlaceholder')}
          maxLength={1000}
          onChange={(event) => setSelector(event.target.value)}
        />
      </div>
      <PlaybookFilterChip filter={filter} />
      <nav className="flex flex-wrap gap-1.5" aria-label={t('statusLabel')}>
        {statuses.map((status) => (
          <Link
            key={status ?? 'all'}
            href={routes.fleet(fleetQuery(filter, { status }))}
            variant="plain"
            aria-current={filter.status === status ? 'true' : undefined}
            className={chipClass(filter.status === status)}
          >
            {t(`status.${status ?? 'all'}`)}
          </Link>
        ))}
      </nav>
    </div>
  )
}

function PlaybookFilterChip({ filter }: { filter: FleetFilter }): ReactNode {
  const t = useTranslations('fleet.playbookFilter')
  const playbook = useFilterPlaybook(filter.playbook)
  if (filter.playbook === undefined) return null
  const title =
    playbook.data !== undefined
      ? playbook.data.title
      : playbook.error !== null
        ? t('unavailable')
        : t('loading')
  return (
    <div className="flex">
      <span className={chipClass(true)}>
        {t('chip', { title })}
        <Link
          href={routes.fleet(fleetQuery(filter, { playbook: undefined }))}
          variant="plain"
          aria-label={t('clear')}
          className="inline-flex"
        >
          <IconClose size={16} />
        </Link>
      </span>
    </div>
  )
}

function PlaybookCell({ playbooks }: { playbooks: MachineSummary['playbooks'] }): ReactNode {
  const t = useTranslations('fleet.playbooks')
  if (playbooks.length === 0) {
    return <span className="text-body-small text-fg-subtle">{t('none')}</span>
  }
  const summary = playbookSummary(playbooks)
  return (
    <span className="flex min-w-0 flex-col text-body-small">
      <span className="truncate">
        {summary.shown.map((item) => item.title).join(', ')}
        {summary.more > 0 ? ` ${t('more', { count: summary.more })}` : ''}
      </span>
      {summary.outdated ? <span className="text-fg-attention">{t('outdated')}</span> : null}
    </span>
  )
}

const ROW_GRID =
  'grid grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_3.5rem_3.5rem_3.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-4'

function percent(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${Math.round(value)}%`
}

function Row({
  machine,
  trend,
  alerting,
}: {
  machine: MachineSummary
  trend: readonly (number | null)[] | undefined
  alerting: boolean
}): ReactNode {
  const t = useTranslations('fleet')
  const locale = useLocale()
  const now = machine.online ? machine.metrics_now : null
  return (
    <li>
      <Link
        href={routes.fleetMachine(machine.id)}
        variant="plain"
        className={cn(
          ROW_GRID,
          'rounded-medium px-4 py-3 transition-colors hover:bg-neutral-muted',
        )}
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2 text-body-medium text-weight-semibold">
            <OnlineDot online={machine.online} revoked={machine.revoked_at !== null} />
            <span className="truncate">{machine.name}</span>
            {alerting ? (
              <span
                role="img"
                aria-label={t('alerting')}
                title={t('alerting')}
                className="size-2 shrink-0 rounded-full bg-[var(--chart-critical)]"
              />
            ) : null}
          </span>
          <LabelChips labels={machine.labels} />
        </span>
        <PlaybookCell playbooks={machine.playbooks} />
        <span className="truncate text-body-small text-fg-muted">
          {[machine.os, machine.arch].filter(Boolean).join(' · ') || t('noFacts')}
        </span>
        <span className="text-body-small tabular-nums text-fg-muted">{percent(now?.cpu)}</span>
        <span className="text-body-small tabular-nums text-fg-muted">
          {percent(now?.memory_percent)}
        </span>
        <span className="text-body-small tabular-nums text-fg-muted">
          {percent(now?.disk_max_percent)}
        </span>
        <span className="min-w-0">
          {trend === undefined ? null : (
            <MetricSparkline
              values={trend}
              metric="cpu"
              label={t('columns.trendLabel', { name: machine.name })}
            />
          )}
        </span>
        <span className="text-right text-body-small text-fg-muted">
          {machine.revoked_at !== null
            ? t('revokedAt', { time: formatRelative(machine.revoked_at, locale) })
            : machine.last_seen_at === null
              ? t('neverSeen')
              : t('seen', { time: formatRelative(machine.last_seen_at, locale) })}
        </span>
      </Link>
    </li>
  )
}

export function FleetList(): ReactNode {
  const t = useTranslations('fleet')
  const root = useTranslations()
  const filter = parseFleetFilter(useSearchParams())
  const workspace = useCurrentWorkspace().current
  const machines = useMachines(workspace?.id ?? null, filter)
  const totalPages = Math.max(1, Math.ceil((machines.data?.total ?? 0) / FLEET_PAGE_SIZE))
  const shown = machines.data?.items ?? []
  const sparklines = useSparklines(
    workspace?.id ?? null,
    shown.filter((machine) => machine.revoked_at === null).map((machine) => machine.id),
    'cpu',
  )
  const open = useOpenAlerts(workspace?.id ?? null)
  const alerting = new Set(
    (open.data ?? []).filter((alert) => alert.state === 'firing').map((alert) => alert.machine_id),
  )

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('subtitle')}</p>
        <div className="flex gap-4">
          <Link href={routes.fleetSearch()} className="text-body-small">
            {t('searchInstalled')}
          </Link>
          <Link href={routes.fleetChanges()} className="text-body-small">
            {t('changesFeed')}
          </Link>
          <Link href={routes.fleetDashboard()} className="text-body-small">
            {t('dashboardView')}
          </Link>
          <Link href={routes.fleetConsistency()} className="text-body-small">
            {t('consistencyView')}
          </Link>
          <Link href={routes.fleetMap()} className="text-body-small">
            {t('mapView')}
          </Link>
          <Link href={routes.fleetServices()} className="text-body-small">
            {t('servicesView')}
          </Link>
        </div>
      </header>
      <HealthSummaryStrip workspaceId={workspace?.id ?? null} />
      <RecommendationSummaryStrip workspaceId={workspace?.id ?? null} />
      <Filters filter={filter} />
      {machines.error !== null ? (
        <Flash tone="danger">
          {translateKey(
            root,
            errorCopyKey(
              ApiError.is(machines.error) ? machines.error : normalizeThrown(machines.error),
              'generic',
            ),
          )}
        </Flash>
      ) : machines.data === undefined ? (
        <div className="flex flex-col gap-2">
          <Skeleton height={56} radius="medium" />
          <Skeleton height={56} radius="medium" />
          <Skeleton height={56} radius="medium" />
        </div>
      ) : machines.data.total === 0 ? (
        <div className="flex flex-col gap-2 rounded-large border border-border-default border-dashed px-6 py-10">
          {filter.playbook !== undefined ? (
            <p className="m-0 text-title-small">{t('playbookFilter.empty')}</p>
          ) : (
            <>
              <p className="m-0 text-title-small">{t('empty')}</p>
              <p className="m-0 text-body-medium text-fg-muted">{t('emptyHint')}</p>
              <code className="w-fit rounded-medium bg-neutral-muted px-3 py-2 font-mono text-body-small">
                sudo scriptsh agent install --server … --playbook … --label role=web
              </code>
              <EnrolAction workspace={workspace} />
            </>
          )}
        </div>
      ) : (
        <>
          <p className="m-0 text-body-small text-fg-muted">
            {t('count', { count: machines.data.total })}
          </p>
          <div className="flex flex-col gap-1 rounded-large border border-border-default bg-default p-1">
            <div
              aria-hidden="true"
              className={cn(ROW_GRID, 'px-4 pt-2 text-body-small text-fg-subtle')}
            >
              <span>{t('columns.machine')}</span>
              <span>{t('columns.playbooks')}</span>
              <span>{t('columns.system')}</span>
              <span>{t('columns.cpu')}</span>
              <span>{t('columns.memory')}</span>
              <span>{t('columns.disk')}</span>
              <span>{t('columns.trend')}</span>
              <span className="text-right">{t('columns.seen')}</span>
            </div>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {machines.data.items.map((machine) => (
                <Row
                  key={machine.id}
                  machine={machine}
                  trend={sparklines.data?.series[machine.id]}
                  alerting={alerting.has(machine.id)}
                />
              ))}
            </ul>
          </div>
          {totalPages > 1 ? (
            <nav className="flex gap-3 text-body-small" aria-label={t('pages')}>
              {filter.page > 1 ? (
                <Link href={routes.fleet(fleetQuery(filter, { page: filter.page - 1 }))}>
                  {t('previous')}
                </Link>
              ) : null}
              {filter.page < totalPages ? (
                <Link href={routes.fleet(fleetQuery(filter, { page: filter.page + 1 }))}>
                  {t('next')}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}

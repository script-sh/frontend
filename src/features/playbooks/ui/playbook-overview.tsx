'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { BarList } from '@/shared/ui/chart/bar-list'
import { ColumnChart } from '@/shared/ui/chart/column-chart'
import { StatTile } from '@/shared/ui/chart/stat-tile'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import type { PeriodTotals } from '../api/stats'
import type { PlaybookResponse, RunResponse } from '../api/types'
import { playbookQueryOptions, runsQueryOptions, statsQueryOptions } from '../model/queries'
import { stopsByStep } from '../model/run-stats'
import { runSummary } from '../model/run-summary'
import { readStoredDrafts, type StoredDrafts } from '../model/stored-drafts'
import { DraftPendingBanner } from './draft-pending-banner'
import { PlaybookAbout } from './playbook-about'
import { RecentRuns } from './recent-runs'

const DAYS = 30
const RAIL = 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_var(--rail-width)]'

export function PlaybookOverviewSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <Skeleton key={tile} height={84} radius="medium" />
        ))}
      </div>
      <Skeleton height={260} radius="medium" />
    </div>
  )
}

export function PlaybookOverview({ playbookId }: { playbookId: string }): ReactNode {
  const root = useTranslations()
  const query = useQuery(playbookQueryOptions(playbookId))
  const [drafts, setDrafts] = useState<StoredDrafts | null>(null)
  const currentVersionNumber = query.data?.current_version.version_number ?? null

  useEffect(() => {
    if (currentVersionNumber === null) return
    setDrafts(readStoredDrafts(playbookId, currentVersionNumber))
  }, [playbookId, currentVersionNumber])

  if (query.data === undefined) {
    const loadError = query.error
    if (loadError === null) return <PlaybookOverviewSkeleton />
    if (loadError.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              loadError.status === 403 ? 'playbooks.errors.notYours' : 'errors.unknown',
            )}
          </span>
          <div className="flex gap-2">
            {loadError.status === 403 ? null : (
              <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
            )}
            <Link href={routes.home()}>{root('errors.goHome')}</Link>
          </div>
        </div>
      </Flash>
    )
  }

  const playbook = query.data
  return (
    <div className="flex flex-col gap-6">
      {drafts === null || drafts.cell === 'L1' ? null : (
        <DraftPendingBanner
          playbookId={playbookId}
          drafts={drafts}
          currentVersionNumber={playbook.current_version.version_number}
        />
      )}
      <Indicators playbookId={playbook.id} />
      <div className={RAIL}>
        <div className="flex min-w-0 flex-col gap-6">
          <RunCharts playbookId={playbookId} playbook={playbook} />
          <RecentRuns
            playbookId={playbookId}
            limit={5}
            actions={
              <Link href={routes.playbookActivity(playbookId)} className="text-body-small">
                {root('playbooks.delivery.dashboard.allRuns')}
              </Link>
            }
          />
        </div>
        <div className="grid content-start gap-4">
          <RunCard playbookId={playbookId} />
          <PlaybookAbout playbook={playbook} />
        </div>
      </div>
    </div>
  )
}

function signed(value: number, locale: string): string {
  if (value === 0) return '±0'
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toLocaleString(locale)}`
}

function share(totals: PeriodTotals): number | null {
  return totals.runs === 0 ? null : Math.round((totals.finished / totals.runs) * 100)
}

export function Indicators({
  playbookId,
  days = DAYS,
  compact = false,
}: {
  playbookId: string
  days?: number
  compact?: boolean
}): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  const runsCopy = useTranslations('playbooks.delivery.runs')
  const locale = useLocale()
  const stats = useQuery(statsQueryOptions(playbookId, days)).data
  const last: RunResponse | undefined = useQuery(runsQueryOptions(playbookId)).data?.items[0]
  const current = stats?.current
  const previous = stats?.previous
  const finished = current === undefined ? null : share(current)
  const before = previous === undefined ? null : share(previous)

  return (
    <div className={cn('grid grid-cols-2 gap-3', compact ? null : 'lg:grid-cols-4')}>
      <StatTile
        label={t('fetches', { days })}
        value={current === undefined ? '–' : current.fetches.toLocaleString(locale)}
        detail={
          current === undefined || previous === undefined
            ? undefined
            : t('versus', { delta: signed(current.fetches - previous.fetches, locale), days })
        }
      />
      <StatTile
        label={t('machines', { days })}
        value={current === undefined ? '–' : current.identities.toLocaleString(locale)}
        detail={
          current === undefined || previous === undefined
            ? undefined
            : t('versus', {
                delta: signed(current.identities - previous.identities, locale),
                days,
              })
        }
      />
      <StatTile
        label={t('finished')}
        value={finished === null ? '–' : t('finishedValue', { share: finished })}
        detail={
          current === undefined || current.runs === 0
            ? t('noRuns')
            : before === null || finished === null
              ? t('finishedDetail', { finished: current.finished, total: current.runs })
              : t('versusShare', { delta: signed(finished - before, locale), days })
        }
      />
      <StatTile
        label={t('lastRun')}
        value={
          last === undefined ? (
            '–'
          ) : (
            <Badge tone={runSummary(last).tone}>
              {runsCopy(runSummary(last).key, runSummary(last).values)}
            </Badge>
          )
        }
        detail={last === undefined ? t('noRuns') : formatRelative(last.reported_at, locale)}
      />
    </div>
  )
}

function RunCharts({
  playbookId,
  playbook,
}: {
  playbookId: string
  playbook: PlaybookResponse
}): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  const copy = useTranslations('playbooks')
  const locale = useLocale()
  const stats = useQuery(statsQueryOptions(playbookId, DAYS)).data
  const runs = useQuery(runsQueryOptions(playbookId)).data?.items
  const stops = useMemo(() => (runs === undefined ? [] : stopsByStep(runs)), [runs])

  if (stats === undefined) return <Skeleton height={260} radius="medium" />

  const dayLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  const label = (day: string) => dayLabel.format(new Date(`${day}T12:00:00`))
  const modules = new Map(
    playbook.current_version.steps.map((step) => [step.index + 1, step.payload.module]),
  )
  const chartCopy = {
    labelEvery: 7,
    totalLabel: t('total'),
    showTableLabel: t('showTable'),
    hideTableLabel: t('hideTable'),
    columnHeader: t('day'),
  }

  return (
    <>
      <Panel as="section" className="overflow-hidden">
        <PanelHeader title={t('fetchesTitle')} description={t('fetchesSubtitle')} />
        <div className="px-5 py-4">
          {stats.current.fetches === 0 ? (
            <p className="m-0 text-body-small text-fg-muted">{t('fetchesEmpty')}</p>
          ) : (
            <ColumnChart
              title={t('fetchesTitle')}
              series={[{ id: 'fetches', label: t('fetchesSeries'), color: 'var(--chart-accent)' }]}
              columns={stats.days.map((day) => ({
                key: day.day,
                label: label(day.day),
                values: { fetches: day.fetches },
              }))}
              {...chartCopy}
            />
          )}
        </div>
      </Panel>
      <Panel as="section" className="overflow-hidden">
        <PanelHeader title={t('runsTitle')} description={t('runsSubtitle')} />
        <div className="px-5 py-4">
          {stats.current.runs === 0 ? (
            <p className="m-0 text-body-small text-fg-muted">
              {t('runsEmpty')}{' '}
              <Link href={routes.playbookRun(playbookId)}>{t('runsEmptyLink')}</Link>
            </p>
          ) : (
            <ColumnChart
              title={t('runsTitle')}
              series={[
                { id: 'succeeded', label: t('succeeded'), color: 'var(--chart-neutral)' },
                { id: 'problem', label: t('problem'), color: 'var(--chart-critical)' },
              ]}
              columns={stats.days.map((day) => ({
                key: day.day,
                label: label(day.day),
                values: {
                  succeeded: day.runs.ok + day.runs.clean,
                  problem: day.runs.drift + day.runs.failed,
                },
              }))}
              {...chartCopy}
            />
          )}
        </div>
      </Panel>
      {stops.length === 0 ? null : (
        <Panel as="section" className="overflow-hidden">
          <PanelHeader title={t('stopsTitle')} description={t('stopsSubtitle')} />
          <div className="px-5 py-4">
            <BarList
              title={t('stopsTitle')}
              rows={stops.map((stop) => {
                const module = modules.get(stop.step)
                return {
                  key: String(stop.step),
                  label: (
                    <>
                      {t('stopsStep', { step: stop.step })}
                      {module === undefined ? null : (
                        <span className="ml-1.5 text-fg-muted">{copy(`modules.${module}`)}</span>
                      )}
                    </>
                  ),
                  value: stop.count,
                  valueLabel: t('stopsCount', { count: stop.count }),
                }
              })}
            />
          </div>
        </Panel>
      )}
    </>
  )
}

function RunCard({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  return (
    <Panel as="section" className="flex flex-col gap-3 p-5">
      <h2 className="m-0 text-title-small">{t('runTitle')}</h2>
      <p className="m-0 text-body-small text-fg-muted">{t('runBody')}</p>
      <Link href={routes.playbookRun(playbookId)} className="text-body-small">
        {t('runLink')}
      </Link>
    </Panel>
  )
}

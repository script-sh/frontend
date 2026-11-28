'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useMemo } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { BarList } from '@/shared/ui/chart/bar-list'
import { ColumnChart } from '@/shared/ui/chart/column-chart'
import { StatTile } from '@/shared/ui/chart/stat-tile'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import type { PeriodTotals } from '../api/stats'
import type { PlaybookResponse, RunResponse } from '../api/types'
import { runsQueryOptions, statsQueryOptions } from '../model/queries'
import { stopsByStep } from '../model/run-stats'
import { runSummary } from '../model/run-summary'

const DAYS = 30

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

export function IndicatorsOnceUsed({ playbookId }: { playbookId: string }): ReactNode {
  const stats = useQuery(statsQueryOptions(playbookId, DAYS)).data
  if (stats === undefined || stats.current.fetches + stats.current.runs === 0) return null
  return <Indicators playbookId={playbookId} />
}

export function RunCharts({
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

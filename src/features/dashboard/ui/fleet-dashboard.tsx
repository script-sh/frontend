'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useOpenAlerts } from '@/features/alerts'
import { ChangeCalendar, useChangesCalendar } from '@/features/changes'
import { useMachines } from '@/features/fleet'
import { type HealthGrade, useFleetHealth } from '@/features/health'
import { useRecommendationSummary } from '@/features/recommendations'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { direction, gradeSegments, trendLine } from '../model/dashboard'

const ALL = { page: 1, q: undefined, selector: undefined, status: undefined, playbook: undefined }
const ONLINE = { ...ALL, status: 'online' as const }

const GRADE_FILL: Record<HealthGrade, string> = {
  good: 'var(--fgColor-success)',
  fair: 'var(--fgColor-attention)',
  poor: 'color-mix(in srgb, var(--fgColor-danger) 60%, var(--bgColor-default))',
  critical: 'var(--fgColor-danger)',
  unknown: 'var(--bgColor-muted)',
}

function Tile({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode | undefined
  tone?: 'danger' | 'success' | undefined
}): ReactNode {
  return (
    <div className="flex min-w-[9rem] flex-1 flex-col gap-1 rounded-large border border-border-default bg-default p-4">
      <span className="text-body-small text-fg-muted">{label}</span>
      <span
        className={cn(
          'text-title-page tabular-nums',
          tone === 'danger' && 'text-[var(--fgColor-danger)]',
          tone === 'success' && 'text-[var(--fgColor-success)]',
        )}
      >
        {value}
      </span>
      {hint === undefined ? null : <span className="text-body-small text-fg-muted">{hint}</span>}
    </div>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <section className="flex flex-col gap-3 rounded-large border border-border-default bg-default p-4">
      <h2 className="m-0 text-title-small">{title}</h2>
      {children}
    </section>
  )
}

export function FleetDashboard(): ReactNode {
  const t = useTranslations('dashboard')
  const health = useTranslations('health')
  const root = useTranslations()
  const workspaceId = useCurrentWorkspace().current?.id ?? null
  const all = useMachines(workspaceId, ALL)
  const online = useMachines(workspaceId, ONLINE)
  const fleet = useFleetHealth(workspaceId)
  const alerts = useOpenAlerts(workspaceId)
  const advice = useRecommendationSummary(workspaceId)
  const calendar = useChangesCalendar(workspaceId)

  const firing = (alerts.data ?? []).filter((alert) => alert.state === 'firing')
  const findings = (advice.data?.rules ?? []).reduce((sum, rule) => sum + rule.findings, 0)
  const trend = fleet.data?.trend ?? []
  const line = trendLine(trend, 320, 110)
  const heading = direction(trend)
  const segments = gradeSegments(fleet.data?.grades ?? {})
  const total = all.data?.total
  const up = online.data?.total

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
      </header>

      <div className="flex flex-wrap gap-3">
        <Tile
          label={t('machines')}
          value={total === undefined || up === undefined ? '–' : `${up} / ${total}`}
          hint={t('online')}
          tone={total !== undefined && up !== undefined && up < total ? undefined : 'success'}
        />
        <Tile
          label={t('health')}
          value={fleet.data?.average ?? '–'}
          hint={heading === null ? undefined : t(`direction.${heading}`)}
        />
        <Tile
          label={t('alerts')}
          value={alerts.data === undefined ? '–' : firing.length}
          tone={firing.length > 0 ? 'danger' : 'success'}
          hint={t('firing')}
        />
        <Tile
          label={t('findings')}
          value={advice.data === undefined ? '–' : findings}
          hint={t('toReview')}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t('trend')}>
          {fleet.data === undefined ? (
            <Skeleton height={110} radius="medium" />
          ) : trend.length < 2 ? (
            <p className="m-0 text-body-small text-fg-muted">{t('noTrend')}</p>
          ) : (
            <svg viewBox="0 0 320 110" role="img" aria-label={t('trend')} className="w-full">
              <polyline
                points={line.points}
                fill="none"
                stroke="var(--fgColor-accent)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              {line.last === null ? null : (
                <circle cx={line.last.x} cy={line.last.y} r={3.5} fill="var(--fgColor-accent)" />
              )}
            </svg>
          )}
        </Panel>

        <Panel title={t('grades')}>
          {segments.length === 0 ? (
            <p className="m-0 text-body-small text-fg-muted">{t('noScores')}</p>
          ) : (
            <>
              <div
                className="flex h-6 w-full overflow-hidden rounded-medium"
                role="img"
                aria-label={t('grades')}
              >
                {segments.map((segment) => (
                  <div
                    key={segment.grade}
                    title={`${health(`grades.${segment.grade}`)}: ${segment.count}`}
                    style={{
                      width: `${segment.share * 100}%`,
                      background: GRADE_FILL[segment.grade],
                    }}
                  />
                ))}
              </div>
              <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-body-small">
                {segments.map((segment) => (
                  <li key={segment.grade} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block size-2.5 rounded-full"
                      style={{ background: GRADE_FILL[segment.grade] }}
                    />
                    {health(`grades.${segment.grade}`)} · {segment.count}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel title={t('worst')}>
          {(fleet.data?.worst ?? []).length === 0 ? (
            <p className="m-0 text-body-small text-fg-muted">{t('noScores')}</p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {(fleet.data?.worst ?? []).slice(0, 5).map((item) => (
                <li key={item.machine_id} className="flex items-center gap-3">
                  <Link
                    href={routes.fleetMachine(item.machine_id)}
                    className="min-w-0 flex-1 truncate"
                  >
                    {item.name}
                  </Link>
                  <div className="h-2 w-28 overflow-hidden rounded-full bg-neutral-muted">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, item.score))}%`,
                        background:
                          item.score >= 90
                            ? GRADE_FILL.good
                            : item.score >= 70
                              ? GRADE_FILL.fair
                              : GRADE_FILL.critical,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right text-body-small tabular-nums">{item.score}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel title={t('firingAlerts')}>
          {firing.length === 0 ? (
            <p className="m-0 text-body-small text-fg-muted">{t('noAlerts')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {firing.slice(0, 6).map((alert) => (
                <li
                  key={`${alert.rule.id}-${alert.machine_id}`}
                  className="flex items-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block size-2 rounded-full"
                    style={{ background: 'var(--fgColor-danger)' }}
                  />
                  <Link href={routes.fleetMachine(alert.machine_id)} className="truncate">
                    {alert.machine_name}
                  </Link>
                  <span className="text-body-small text-fg-muted">
                    {translateKey(root, `alerts.metrics.${alert.rule.metric}`)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={t('changes')}>
        {calendar.data === undefined ? (
          <Skeleton height={100} radius="medium" />
        ) : (
          <ChangeCalendar days={calendar.data.days} />
        )}
        <Link href={routes.fleetChanges()} className="text-body-small">
          {t('allChanges')}
        </Link>
      </Panel>
    </div>
  )
}

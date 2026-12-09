'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { JobList } from '@/features/jobs'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Board, type WidgetDefinition } from '@/shared/ui/board/board'
import { ColumnChart } from '@/shared/ui/chart/column-chart'
import { Donut } from '@/shared/ui/chart/donut'
import { Sparkline } from '@/shared/ui/chart/sparkline'
import { CopyId } from '@/shared/ui/copy-block'
import {
  IconActivity,
  IconChart,
  IconCompare,
  IconHistory,
  IconLayers,
  IconPie,
  IconServer,
  IconShieldCheck,
  IconTerminal,
  IconZap,
} from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { StatusPill } from '@/shared/ui/status-pill'
import { Tag } from '@/shared/ui/tag'
import type { PlaybookResponse, StepPayloadJson } from '../api/types'
import { useArrivals } from '../model/arrivals'
import { statsQueryOptions, versionsQueryOptions } from '../model/queries'
import { useExplanation } from '../model/use-explanation'
import { AnalysisPanel } from './analysis-panel'
import { ExplainPanel } from './explain-panel'
import { moduleColor } from './module-mark'
import { PlaybookMachines } from './playbook-machines'
import { PullPanel } from './pull-panel'
import { ReadOnlyStep } from './read-only-step'
import { RecentRuns } from './recent-runs'
import { TagList } from './tag-list'
import { useTargetsLabel } from './use-targets-label'

export type OverviewContext = { playbook: PlaybookResponse }

type Module = StepPayloadJson['module']

const DAYS = 30

function StepsSummary({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks')
  const version = context.playbook.current_version
  return (
    <span className="flex items-center gap-2 text-body-small text-fg-muted">
      <span className="tabular-nums">{t('list.steps', { count: version.steps.length })}</span>
      <Tag>{t('versions.version', { number: version.version_number })}</Tag>
    </span>
  )
}

function StepsBody({ context }: { context: OverviewContext }): ReactNode {
  const { playbook } = context
  const version = playbook.current_version
  const steps = version.steps
  const explanation = useExplanation(version.id, playbook.workspace_id)
  const landing = useArrivals(
    version.id,
    steps.map((step) => step.hash_id),
  )
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (landing.arrived.size === 0) return
    list.current
      ?.querySelector('[data-landed="true"]')
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [landing.arrived])

  return (
    <div className="flex flex-col gap-3">
      <div data-spotlight="explain">
        <ExplainPanel explanation={explanation} />
      </div>
      <ol ref={list} data-spotlight="steps" className="m-0 flex list-none flex-col gap-2 p-0">
        {steps.map((step, position) => (
          <ReadOnlyStep
            key={step.hash_id + String(step.index)}
            step={step}
            disclosure="collapsible"
            explanation={explanation.stepText.get(step.index)}
            landed={landing.arrived.has(position)}
          />
        ))}
      </ol>
    </div>
  )
}

function useModuleParts(playbook: PlaybookResponse) {
  const t = useTranslations('playbooks.modules')
  return useMemo(() => {
    const counts = new Map<Module, number>()
    for (const step of playbook.current_version.steps) {
      counts.set(step.payload.module, (counts.get(step.payload.module) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([module, value]) => ({
        key: module,
        label: t(module),
        value,
        color: moduleColor(module),
      }))
  }, [playbook, t])
}

function ModulesBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks.board')
  const parts = useModuleParts(context.playbook)
  return (
    <Donut
      title={t('modules.title')}
      parts={parts}
      center={context.playbook.current_version.steps.length}
    />
  )
}

function RunBody({ context }: { context: OverviewContext }): ReactNode {
  const { playbook } = context
  const version = playbook.current_version
  return (
    <PullPanel
      playbookId={playbook.id}
      versionId={version.id}
      playbookShortId={playbook.short_id}
      versionShortId={version.short_id}
      offerLatest
      pullable={version.pullable}
      revokedAt={version.revoked_at}
      visibility={playbook.visibility}
      latestLinkEnabled={playbook.latest_link_enabled}
      targets={version.targets}
      requiredVariables={version.required_variables}
      modules={version.steps.map((step) => step.payload.module)}
    />
  )
}

function RunSummary({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks.delivery.widgets')
  return (
    <Link href={routes.playbookRun(context.playbook.id)} className="text-body-small">
      {t('run.machines')}
    </Link>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <dt className="text-body-small text-fg-muted">{label}</dt>
      <dd className="m-0 flex min-w-0 flex-wrap justify-end gap-1 text-right text-body-small text-fg-default">
        {children}
      </dd>
    </div>
  )
}

function When({ at }: { at: string }): ReactNode {
  const locale = useLocale()
  return (
    <time dateTime={at} title={formatAbsolute(at, locale)}>
      {formatRelative(at, locale)}
    </time>
  )
}

function FactsBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks')
  const board = useTranslations('playbooks.board')
  const copy = useTranslations('common.copy')
  const labelTargets = useTargetsLabel()
  const { playbook } = context
  const lastPulled = playbook.pulls.last_pulled_at

  return (
    <div className="flex flex-col gap-3">
      <dl className="m-0 divide-y divide-border-muted">
        <Fact label={t('about.osTarget')}>
          {playbook.current_version.targets.map((target) => (
            <Tag key={target} mono>
              {labelTargets([target])}
            </Tag>
          ))}
        </Fact>
        <Fact label={board('facts.access')}>
          <StatusPill tone={playbook.visibility === 'private' ? 'neutral' : 'attention'}>
            {t(`settings.access.${playbook.visibility}`)}
          </StatusPill>
        </Fact>
        <Fact label={t('about.updated')}>
          <When at={playbook.updated_at} />
        </Fact>
        <Fact label={t('about.created')}>
          <When at={playbook.created_at} />
        </Fact>
        <Fact label={t('delivery.pulls.label')}>
          <span className="tabular-nums">{playbook.pulls.count}</span>
          <span className="text-fg-subtle">
            · {lastPulled === null ? t('delivery.pulls.never') : <When at={lastPulled} />}
          </span>
        </Fact>
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-body-small">
        <span className="text-fg-muted">{t('tags.label')}</span>
        {playbook.tags.length === 0 ? (
          <Link href={routes.playbookSettings(playbook.id)}>{t('settings.tags.add')}</Link>
        ) : (
          <TagList tags={playbook.tags} />
        )}
      </div>
      <CopyId value={playbook.id} label={copy('playbookId')} />
    </div>
  )
}

function Tile({
  label,
  value,
  series,
}: {
  label: string
  value: ReactNode
  series?: readonly number[]
}): ReactNode {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-medium bg-muted px-3 py-2.5">
      <span className="truncate text-body-small text-fg-muted">{label}</span>
      <span className="text-title-medium text-weight-semibold tabular-nums">{value}</span>
      {series === undefined ? null : <Sparkline values={series} label={label} />}
    </div>
  )
}

function UsageBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  const w = useTranslations('playbooks.delivery.widgets')
  const locale = useLocale()
  const stats = useQuery(statsQueryOptions(context.playbook.id, DAYS)).data
  if (stats === undefined) return <Skeleton height={120} radius="medium" />
  const { current, days } = stats
  const finished = current.runs === 0 ? null : Math.round((current.finished / current.runs) * 100)
  return (
    <div className="grid grid-cols-2 gap-2">
      <Tile
        label={t('fetches', { days: DAYS })}
        value={current.fetches.toLocaleString(locale)}
        series={days.map((day) => day.fetches)}
      />
      <Tile
        label={t('machines', { days: DAYS })}
        value={current.identities.toLocaleString(locale)}
        series={days.map((day) => day.identities)}
      />
      <Tile
        label={t('finished')}
        value={finished === null ? '–' : t('finishedValue', { share: finished })}
      />
      <Tile label={w('usage.runs', { days: DAYS })} value={current.runs.toLocaleString(locale)} />
    </div>
  )
}

function RunsChartBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks.delivery.dashboard')
  const locale = useLocale()
  const stats = useQuery(statsQueryOptions(context.playbook.id, DAYS)).data
  if (stats === undefined) return <Skeleton height={200} radius="medium" />
  if (stats.current.runs === 0) {
    return <p className="m-0 text-body-small text-fg-muted">{t('runsEmpty')}</p>
  }
  const dayLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  return (
    <ColumnChart
      title={t('runsTitle')}
      series={[
        { id: 'succeeded', label: t('succeeded'), color: 'var(--chart-neutral)' },
        { id: 'problem', label: t('problem'), color: 'var(--chart-critical)' },
      ]}
      columns={stats.days.map((day) => ({
        key: day.day,
        label: dayLabel.format(new Date(`${day.day}T12:00:00`)),
        values: {
          succeeded: day.runs.ok + day.runs.clean,
          problem: day.runs.drift + day.runs.failed,
        },
      }))}
      labelEvery={7}
      totalLabel={t('total')}
      showTableLabel={t('showTable')}
      hideTableLabel={t('hideTable')}
      columnHeader={t('day')}
    />
  )
}

function JobsBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('jobs.list')
  return (
    <JobList
      source={{ playbookId: context.playbook.id }}
      workspaceId={context.playbook.workspace_id}
      title={t('title')}
      limit={5}
      show="machine"
    />
  )
}

function SafetyBody({ context }: { context: OverviewContext }): ReactNode {
  return <AnalysisPanel versionId={context.playbook.current_version.id} />
}

function VersionsBody({ context }: { context: OverviewContext }): ReactNode {
  const t = useTranslations('playbooks.versions')
  const { playbook } = context
  const versions = useQuery(versionsQueryOptions(playbook.id, 1)).data
  if (versions === undefined) return <Skeleton height={160} radius="medium" />
  const items = versions.items.slice(0, 6)
  return (
    <div className="flex flex-col gap-3">
      <ol className="m-0 flex list-none flex-col p-0">
        {items.map((version, index) => {
          const current = version.id === playbook.current_version.id
          const previous = items[index + 1]
          return (
            <li
              key={version.id}
              className="group/version relative flex items-center gap-3 py-1.5 pl-5"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-[5px] w-px bg-border-default group-first/version:top-1/2 group-last/version:bottom-1/2"
              />
              <span
                aria-hidden="true"
                className={
                  current
                    ? 'absolute left-0 size-[11px] rounded-full border-2 border-[var(--borderColor-accent-emphasis)] bg-default'
                    : 'absolute left-[2px] size-[7px] rounded-full bg-border-neutral-emphasis'
                }
              />
              <Link
                href={routes.playbookVersion(playbook.id, version.id)}
                className="whitespace-nowrap font-mono text-body-small text-weight-medium"
              >
                v{version.version_number}
              </Link>
              {current ? <StatusPill tone="accent">{t('current')}</StatusPill> : null}
              {version.revoked_at === null ? null : (
                <StatusPill tone="danger">{t('revokedShort')}</StatusPill>
              )}
              <span className="ml-auto flex items-center gap-2 whitespace-nowrap text-body-small text-fg-subtle">
                <When at={version.created_at} />
                {previous === undefined ? null : (
                  <Link
                    href={routes.playbookCompare(playbook.id, {
                      base: previous.id,
                      head: version.id,
                    })}
                    variant="plain"
                    aria-label={t('compare.action')}
                    className="inline-flex rounded-small p-0.5 text-fg-subtle opacity-0 transition-opacity group-hover/version:opacity-100 hover:text-fg-default focus-visible:opacity-100"
                  >
                    <IconCompare size={14} />
                  </Link>
                )}
              </span>
            </li>
          )
        })}
      </ol>
      {versions.total > items.length ? (
        <Link href={routes.playbookVersions(playbook.id)} className="text-body-small">
          {t('seeAll', { count: versions.total })}
        </Link>
      ) : null}
    </div>
  )
}

function MachinesBody({ context }: { context: OverviewContext }): ReactNode {
  return <PlaybookMachines playbookId={context.playbook.id} />
}

function ReportsBody({ context }: { context: OverviewContext }): ReactNode {
  return <RecentRuns playbookId={context.playbook.id} limit={5} />
}

function useOverviewWidgets(): ReadonlyArray<WidgetDefinition<OverviewContext>> {
  const t = useTranslations('playbooks.board')
  const w = useTranslations('playbooks.delivery.widgets')
  return useMemo(
    () => [
      {
        id: 'steps',
        icon: <IconLayers />,
        title: t('steps.title'),
        description: t('steps.description'),
        defaultSpan: 8,
        defaultRows: 7,
        minSpan: 6,
        Summary: StepsSummary,
        Body: StepsBody,
      },
      {
        id: 'run',
        icon: <IconTerminal />,
        title: w('run.title'),
        description: w('run.description'),
        hint: w('run.hint'),
        defaultSpan: 4,
        defaultRows: 7,
        minSpan: 4,
        flush: true,
        spotlight: 'run_command',
        Summary: RunSummary,
        Body: RunBody,
      },
      {
        id: 'facts',
        icon: <IconZap />,
        title: t('facts.title'),
        description: t('facts.description'),
        defaultSpan: 4,
        defaultRows: 6,
        Body: FactsBody,
      },
      {
        id: 'safety',
        icon: <IconShieldCheck />,
        title: t('safety.title'),
        description: t('safety.description'),
        hint: t('safety.hint'),
        defaultSpan: 4,
        defaultRows: 6,
        flush: true,
        spotlight: 'safety_review',
        Body: SafetyBody,
      },
      {
        id: 'modules',
        icon: <IconPie />,
        title: t('modules.title'),
        description: t('modules.description'),
        defaultSpan: 4,
        defaultRows: 3,
        Body: ModulesBody,
      },
      {
        id: 'versions',
        icon: <IconHistory />,
        title: t('versions.title'),
        description: t('versions.description'),
        defaultSpan: 4,
        defaultRows: 3,
        Body: VersionsBody,
      },
      {
        id: 'usage',
        icon: <IconChart />,
        title: w('usage.title'),
        description: w('usage.description'),
        hint: w('usage.hint'),
        defaultSpan: 6,
        defaultRows: 5,
        Body: UsageBody,
      },
      {
        id: 'runsChart',
        icon: <IconActivity />,
        title: t('runsChart.title'),
        description: t('runsChart.description'),
        defaultSpan: 6,
        defaultRows: 5,
        Body: RunsChartBody,
      },
      {
        id: 'jobs',
        icon: <IconServer />,
        title: t('jobs.title'),
        description: t('jobs.description'),
        defaultSpan: 12,
        defaultRows: 3,
        flush: true,
        Body: JobsBody,
      },
      {
        id: 'reports',
        icon: <IconActivity />,
        title: w('reports.title'),
        description: w('reports.description'),
        defaultSpan: 6,
        defaultRows: 4,
        defaultHidden: true,
        flush: true,
        Body: ReportsBody,
      },
      {
        id: 'machines',
        icon: <IconServer />,
        title: t('machines.title'),
        description: t('machines.description'),
        defaultSpan: 12,
        defaultRows: 6,
        defaultHidden: true,
        flush: true,
        Body: MachinesBody,
      },
    ],
    [t, w],
  )
}

export function OverviewBoard({
  playbook,
  toolbar,
}: {
  playbook: PlaybookResponse
  toolbar?: ReactNode
}): ReactNode {
  const t = useTranslations('playbooks.board')
  const session = useSession()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  const widgets = useOverviewWidgets()
  const context = useMemo(() => ({ playbook }), [playbook])
  return (
    <Board
      label={t('label')}
      storageKey={userId === null ? null : `sh:board:playbook:${userId}`}
      widgets={widgets}
      context={context}
      toolbar={toolbar}
    />
  )
}

'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import {
  IconChevronDown,
  IconChevronRight,
  IconGlobe,
  IconPerson,
  IconServer,
} from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Machine, MachineVulnerabilities, TimelineEntry } from '../api/machines'
import { machineLabel } from '../model/machine-label'
import {
  machinesQueryOptions,
  machineTimelineQueryOptions,
  vulnerabilitiesQueryOptions,
} from '../model/queries'
import { type RunOutcome, runSummary } from '../model/run-summary'
import {
  advisoryUrl,
  fixesAvailable,
  packageState,
  upgradeTarget,
} from '../model/vulnerability-view'

const ENROLLED = /^host:([0-9a-f-]{36})$/

export function enrolledMachineId(identity: string): string | null {
  return ENROLLED.exec(identity)?.[1] ?? null
}

function When({ at }: { at: string }): ReactNode {
  const locale = useLocale()
  return (
    <time dateTime={at} title={formatAbsolute(at, locale)}>
      {formatRelative(at, locale)}
    </time>
  )
}

function Identity({ machine }: { machine: Machine }): ReactNode {
  const t = useTranslations('playbooks.machines')
  const label = machineLabel(machine)

  if (label.kind === 'machine') {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <IconServer />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-body-medium text-weight-medium">
            {label.name ?? t('deletedToken')}
          </span>
          <span className="truncate text-body-small text-fg-muted">
            {[t('machineToken'), machine.address].filter(Boolean).join(' · ')}
          </span>
        </span>
      </span>
    )
  }
  if (label.kind === 'member') {
    return (
      <span className="flex min-w-0 items-center gap-2">
        <IconPerson />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-body-medium text-weight-medium">
            {label.username ?? t('formerMember')}
          </span>
          <span className="truncate text-body-small text-fg-muted">
            {[label.tokenName, machine.address].filter(Boolean).join(' · ')}
          </span>
        </span>
      </span>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      <IconGlobe />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-mono text-body-medium">
          {label.address ?? t('unknownAddress')}
        </span>
        <span className="truncate text-body-small text-fg-muted">
          {label.network ? t('anonymousNetwork') : t('anonymous')}
        </span>
      </span>
    </span>
  )
}

function RunBadge({ run }: { run: RunOutcome }): ReactNode {
  const t = useTranslations('playbooks.delivery.runs')
  const summary = runSummary(run)
  return <Badge tone={summary.tone}>{t(summary.key, summary.values)}</Badge>
}

function Timeline({ playbookId, identity }: { playbookId: string; identity: string }): ReactNode {
  const t = useTranslations('playbooks.machines')
  const query = useQuery(machineTimelineQueryOptions(playbookId, identity))

  if (query.data === undefined) {
    return <Skeleton height={48} radius="medium" />
  }
  return (
    <ol className="m-0 flex list-none flex-col gap-2 border-border-muted border-l-2 py-1 pl-4">
      {query.data.items.map((entry) => (
        <TimelineRow
          key={`${entry.type}-${entry.at}-${entry.version_id}`}
          playbookId={playbookId}
          entry={entry}
        />
      ))}
      {query.data.items.length === 0 ? (
        <li className="text-body-small text-fg-subtle">{t('timelineEmpty')}</li>
      ) : null}
    </ol>
  )
}

function TimelineRow({ playbookId, entry }: { playbookId: string; entry: TimelineEntry }) {
  const t = useTranslations('playbooks.machines')
  const details =
    entry.type === 'pull'
      ? [entry.cached ? t('cached') : null, entry.user_agent, entry.address]
      : [
          entry.os,
          entry.seconds === null ? null : t('seconds', { seconds: entry.seconds }),
          entry.address,
        ]

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-small">
      {entry.type === 'run' && entry.status !== null ? (
        <RunBadge
          run={{
            status: entry.status,
            step: entry.step ?? 0,
            total: entry.total ?? 0,
            exit_code: entry.exit_code ?? 0,
            drifted: entry.drifted,
          }}
        />
      ) : (
        <Badge>{t('fetched')}</Badge>
      )}
      <Link href={routes.playbookVersion(playbookId, entry.version_id)}>
        {t('version', { number: entry.version_number })}
      </Link>
      <span className="min-w-0 truncate text-fg-muted">
        {details.filter((part): part is string => part !== null && part !== '').join(' · ')}
      </span>
      <span className="ml-auto text-fg-subtle">
        <When at={entry.at} />
      </span>
    </li>
  )
}

function Packages({ found }: { found: MachineVulnerabilities }): ReactNode {
  const t = useTranslations('playbooks.machines.packages')
  return (
    <div className="mb-4 flex flex-col gap-2">
      <span className="text-body-small text-weight-medium">{t('title')}</span>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {found.packages.map((item) => {
          const state = packageState(found, item)
          return (
            <li key={item.name} className="flex flex-col gap-1 text-body-small">
              <span className="flex flex-wrap items-center gap-2">
                <code className="font-mono">
                  {item.name} {item.version}
                </code>
                <Badge tone={state === 'fixable' ? 'attention' : 'neutral'}>
                  {t(state, { count: item.fixable.length })}
                </Badge>
                {upgradeTarget(item) === null ? null : (
                  <span className="text-fg-default">
                    {t('upgrade', { version: upgradeTarget(item) ?? '' })}
                  </span>
                )}
                {item.unfixed > 0 ? (
                  <span className="text-fg-subtle">{t('unfixed', { count: item.unfixed })}</span>
                ) : null}
              </span>
              {item.fixable.length === 0 ? null : (
                <details className="pl-4 text-fg-muted">
                  <summary className="cursor-pointer">
                    {t('advisories', { count: item.fixable.length })}
                  </summary>
                  <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0">
                    {item.fixable.map((fix) => (
                      <li key={fix.advisory}>
                        <a href={advisoryUrl(fix.advisory)} target="_blank" rel="noreferrer">
                          {fix.cve ?? fix.advisory}
                        </a>
                        {' · '}
                        {t('fixedIn', { version: fix.fixed })}
                        {fix.summary === '' ? null : ` · ${fix.summary}`}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          )
        })}
      </ul>
      <span className="text-body-small text-fg-subtle">{t('hint')}</span>
    </div>
  )
}

function MachineRow({
  playbookId,
  machine,
  vulnerabilities,
}: {
  playbookId: string
  machine: Machine
  vulnerabilities: MachineVulnerabilities | undefined
}) {
  const t = useTranslations('playbooks.machines')
  const [open, setOpen] = useState(false)
  const fleetId = enrolledMachineId(machine.identity)

  return (
    <li className="border-border-muted border-t first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'grid w-full cursor-pointer grid-cols-[1.25rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)_5rem_7rem] items-center gap-4 bg-transparent px-5 py-3 text-left',
          'hover:bg-[var(--bgColor-muted)]',
        )}
      >
        <span className="text-fg-subtle">{open ? <IconChevronDown /> : <IconChevronRight />}</span>
        <Identity machine={machine} />
        <span className="text-body-small">
          {machine.last_pull === null
            ? t('noFetch')
            : t('version', { number: machine.last_pull.version_number })}
        </span>
        <span className="flex min-w-0 items-center gap-2 text-body-small text-fg-muted">
          {machine.last_run === null ? (
            t('noRun')
          ) : (
            <>
              <RunBadge run={machine.last_run} />
              {fixesAvailable(vulnerabilities) > 0 ? (
                <Badge tone="attention">
                  {t('packages.fixesBadge', { count: fixesAvailable(vulnerabilities) })}
                </Badge>
              ) : null}
              <span className="truncate">{machine.last_run.os}</span>
            </>
          )}
        </span>
        <span className="text-right text-body-small tabular-nums">{machine.pulls}</span>
        <span className="text-right text-body-small text-fg-subtle">
          <When at={machine.last_seen_at} />
        </span>
      </button>
      {open ? (
        <div className="px-5 pb-4 pl-14">
          {fleetId === null ? null : (
            <p className="m-0 mb-3 text-body-small">
              <Link href={routes.fleetMachine(fleetId)}>{t('openInFleet')}</Link>
            </p>
          )}
          {vulnerabilities === undefined ? null : <Packages found={vulnerabilities} />}
          <Timeline playbookId={playbookId} identity={machine.identity} />
        </div>
      ) : null}
    </li>
  )
}

export function PlaybookMachinesSkeleton(): ReactNode {
  return <Skeleton height={240} radius="medium" />
}

export function PlaybookMachines({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.machines')
  const root = useTranslations()
  const query = useQuery(machinesQueryOptions(playbookId))
  const vulnerabilities = useQuery(vulnerabilitiesQueryOptions(playbookId))
  const byMachine = new Map(
    (vulnerabilities.data?.items ?? []).map((found) => [found.key, found] as const),
  )

  if (query.data === undefined) {
    if (query.error === null) return <PlaybookMachinesSkeleton />
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>{t('loadFailed')}</span>
          <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
        </div>
      </Flash>
    )
  }
  const machines = query.data.items

  return (
    <Panel as="section" className="overflow-hidden">
      <PanelHeader title={t('title')} description={t('subtitle')} />
      {machines.length === 0 ? (
        <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <>
          <div className="grid grid-cols-[1.25rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)_5rem_7rem] gap-4 border-border-muted border-b px-5 py-2 text-body-small text-fg-subtle">
            <span />
            <span>{t('columns.identity')}</span>
            <span>{t('columns.version')}</span>
            <span>{t('columns.run')}</span>
            <span className="text-right">{t('columns.fetches')}</span>
            <span className="text-right">{t('columns.seen')}</span>
          </div>
          <ul className="m-0 flex list-none flex-col p-0">
            {machines.map((machine) => (
              <MachineRow
                key={machine.identity}
                playbookId={playbookId}
                machine={machine}
                vulnerabilities={byMachine.get(machine.identity)}
              />
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

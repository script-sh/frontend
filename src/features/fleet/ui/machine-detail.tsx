'use client'

import { notFound } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { MachineTimeline } from '@/features/changes'
import { MachineHealth } from '@/features/health'
import { MachineTools } from '@/features/inspections'
import { MachineInventory } from '@/features/inventory'
import { MachineLive } from '@/features/live'
import {
  AvailabilityStrip,
  DEFAULT_RANGE,
  DiskForecast,
  MachineMetrics,
  type MetricsRange,
  parseRange,
} from '@/features/metrics'
import { MachineRecommendations } from '@/features/recommendations'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatAbsolute, formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { CopyId } from '@/shared/ui/copy-block'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { UnderlineNav, UnderlineNavItem } from '@/shared/ui/underline-nav'
import type { Machine, MachineFacts } from '../api/fleet'
import { labelsFrom, labelsText } from '../model/fleet-filter'
import { useChangeMachine, useMachine, useRevokeMachine } from '../model/use-fleet'
import { LabelChips, OnlineDot } from './machine-bits'

const PACKAGES_SHOWN = 200

function Row({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-4 px-5 py-2.5">
      <dt className="text-body-medium text-fg-muted">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-body-medium">{children}</dd>
    </div>
  )
}

function gigabytes(mb: number): string {
  return `${(mb / 1024).toFixed(1)} GB`
}

type MachineTab =
  | 'overview'
  | 'inventory'
  | 'recommendations'
  | 'timeline'
  | 'tools'
  | 'packages'
  | 'services'
  | 'jobs'

const MACHINE_TABS: readonly MachineTab[] = [
  'overview',
  'inventory',
  'recommendations',
  'timeline',
  'tools',
  'packages',
  'services',
  'jobs',
]

function DiskMeter({
  label,
  used,
  size,
  caption,
}: {
  label: string
  used: number
  size: number
  caption: string
}): ReactNode {
  const share = size === 0 ? 0 : Math.min(used / size, 1)
  const fill =
    share >= 0.9
      ? 'var(--chart-critical)'
      : share >= 0.75
        ? 'var(--fgColor-attention)'
        : 'var(--chart-accent)'
  return (
    <div className="flex flex-col gap-1.5 px-5 py-2.5">
      <div className="flex justify-between gap-3 text-body-small">
        <span className="font-mono text-fg-default">{label}</span>
        <span className="text-fg-muted">{caption}</span>
      </div>
      <meter className="sr-only" aria-label={label} min={0} max={1} value={share} />
      <div
        aria-hidden="true"
        className="h-2 overflow-hidden rounded-full bg-[var(--bgColor-accent-muted)]"
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${share * 100}%`, backgroundColor: fill }}
        />
      </div>
    </div>
  )
}

function PlaybooksPanel({ playbooks }: { playbooks: Machine['playbooks'] }): ReactNode {
  const t = useTranslations('fleet.playbooks')
  const locale = useLocale()
  return (
    <Panel>
      <PanelHeader title={t('title')} />
      {playbooks.length === 0 ? (
        <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 px-5 py-4">
          {playbooks.map((item) => (
            <li
              key={item.playbook_id}
              className="flex flex-wrap items-center gap-2 text-body-medium"
            >
              <Link href={routes.playbookVersion(item.playbook_id, item.version_id)}>
                {item.title}
              </Link>
              <span className="text-body-small text-fg-muted">
                {t(item.via === 'apply' ? 'applied' : 'fetched', {
                  number: item.version_number,
                  time: formatRelative(item.last_at, locale),
                })}
              </span>
              {item.current ? null : <Badge tone="attention">{t('notLatest')}</Badge>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function SystemPanel({ facts }: { facts: MachineFacts }): ReactNode {
  const t = useTranslations('fleet.facts')
  const days = Math.floor(facts.uptime_seconds / 86_400)
  const hours = Math.floor((facts.uptime_seconds % 86_400) / 3600)

  return (
    <>
      <Panel>
        <PanelHeader title={t('system')} />
        <dl className="m-0 py-2">
          <Row label={t('os')}>
            {facts.os.pretty_name || `${facts.os.id} ${facts.os.version_id}`}
          </Row>
          <Row label={t('kernel')}>{facts.kernel || '—'}</Row>
          <Row label={t('arch')}>{facts.arch || '—'}</Row>
          <Row label={t('cpus')}>{facts.cpus}</Row>
          <Row label={t('memory')}>{gigabytes(facts.memory_mb)}</Row>
          <Row label={t('uptime')}>{t('uptimeValue', { days, hours })}</Row>
        </dl>
      </Panel>
      {facts.disks.length === 0 ? null : (
        <Panel>
          <PanelHeader title={t('disks')} />
          <div className="py-2">
            {facts.disks.map((disk) => (
              <DiskMeter
                key={disk.mount}
                label={disk.mount}
                used={disk.size_mb - disk.free_mb}
                size={disk.size_mb}
                caption={t('diskValue', {
                  free: gigabytes(disk.free_mb),
                  size: gigabytes(disk.size_mb),
                })}
              />
            ))}
          </div>
        </Panel>
      )}
    </>
  )
}

function ServicesPanel({ facts }: { facts: MachineFacts }): ReactNode {
  const t = useTranslations('fleet.facts')
  return (
    <Panel>
      <PanelHeader
        title={t('services', { count: facts.services.length })}
        description={facts.services.length === 0 ? t('noServices') : undefined}
      />
      {facts.services.length === 0 ? null : (
        <ul className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 px-5 py-3 lg:grid-cols-3">
          {facts.services.map((service) => (
            <li key={service.name} className="flex items-center gap-2 text-body-small">
              <OnlineDot online={service.active} revoked={false} />
              <span className="truncate font-mono">{service.name}</span>
              {service.enabled ? <span className="text-fg-subtle">{t('enabled')}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function PackagesPanel({ facts }: { facts: MachineFacts }): ReactNode {
  const t = useTranslations('fleet.facts')
  const [filter, setFilter] = useState('')
  if (facts.packages === null) return <Flash tone="info">{t('noPackages')}</Flash>
  const packages = Object.entries(facts.packages.items)
    .filter(([name]) => name.includes(filter.trim().toLowerCase()))
    .sort(([a], [b]) => a.localeCompare(b))

  return (
    <Panel>
      <PanelHeader
        title={t('packages', {
          count: Object.keys(facts.packages.items).length,
          manager: facts.packages.manager,
        })}
        description={facts.packages.truncated ? t('truncated') : undefined}
      />
      <div className="flex flex-col gap-3 px-5 py-3">
        <Input
          size="medium"
          type="search"
          value={filter}
          aria-label={t('filterPackages')}
          placeholder={t('filterPackages')}
          onChange={(event) => setFilter(event.target.value)}
        />
        <ul className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-0.5 lg:grid-cols-3">
          {packages.slice(0, PACKAGES_SHOWN).map(([name, version]) => (
            <li key={name} className="flex justify-between gap-3 font-mono text-body-small">
              <span className="truncate">{name}</span>
              <span className="shrink-0 text-fg-muted">{version}</span>
            </li>
          ))}
        </ul>
        {packages.length > PACKAGES_SHOWN ? (
          <p className="m-0 text-body-small text-fg-muted">
            {t('morePackages', { count: packages.length - PACKAGES_SHOWN })}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}

function Manage({ machine }: { machine: Machine }): ReactNode {
  const t = useTranslations('fleet')
  const root = useTranslations()
  const [name, setName] = useState(machine.name)
  const [labels, setLabels] = useState(labelsText(machine.labels))
  const [confirming, setConfirming] = useState(false)
  const change = useChangeMachine(machine.id)
  const revoke = useRevokeMachine(machine.id)
  const changeError =
    change.error === null ? null : translateKey(root, errorCopyKey(change.error, 'generic'))

  return (
    <Panel>
      <PanelHeader title={t('manage')} description={t('manageHint')} />
      <form
        className="flex flex-col gap-4 px-5 py-4"
        onSubmit={(event) => {
          event.preventDefault()
          change.mutate({ name: name.trim(), labels: labelsFrom(labels) })
        }}
      >
        <Field label={t('name')}>
          <Input
            size="medium"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label={t('labels')} description={t('labelsHint')}>
          <Textarea
            monospace
            minRows={3}
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
          />
        </Field>
        {changeError === null ? null : <Flash tone="danger">{changeError}</Flash>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" loading={change.isPending}>
            {t('save')}
          </Button>
          {machine.revoked_at === null ? (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              {t('revoke')}
            </Button>
          ) : null}
        </div>
      </form>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('revokeTitle', { name: machine.name })}
        description={t('revokeBody')}
        confirmLabel={t('revoke')}
        cancelLabel={root('common.cancel')}
        busy={revoke.isPending}
        onConfirm={() => {
          revoke.mutate(undefined, { onSettled: () => setConfirming(false) })
        }}
      />
    </Panel>
  )
}

export type MachineDetailProps = {
  id: string
  jobs(machineId: string, workspaceId: string): ReactNode
}

export function MachineDetail({ id, jobs }: MachineDetailProps): ReactNode {
  const t = useTranslations('fleet')
  const copy = useTranslations('common.copy')
  const root = useTranslations()
  const locale = useLocale()
  const query = useMachine(id)
  const machine = query.data
  const router = useRouter()
  const params = useSearchParams()
  const requested = params.get('tab')
  const range = parseRange(params.get('range'))
  const selected = MACHINE_TABS.find((tab) => tab === requested) ?? 'overview'
  const role = useWorkspaceRole(machine?.workspace_id)
  const admin = allows(role, 'manage')
  const editor = allows(role, 'edit')

  if (query.error !== null) {
    const error = ApiError.is(query.error) ? query.error : normalizeThrown(query.error)
    if (error.status === 404) notFound()
    return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
  }
  if (machine === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-4 px-4 py-8 md:px-10 md:py-12">
        <Skeleton height={48} radius="medium" />
        <Skeleton height={240} radius="medium" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <nav className="text-body-small">
        <Link href={routes.fleet()}>{t('title')}</Link>
      </nav>
      <header className="flex flex-col gap-2">
        <h1 className="m-0 flex items-center gap-3 text-title-page">
          <OnlineDot online={machine.online} revoked={machine.revoked_at !== null} />
          {machine.name}
        </h1>
        <LabelChips labels={machine.labels} />
        <p className="m-0 text-body-small text-fg-muted">
          {machine.revoked_at !== null
            ? t('revokedAt', { time: formatAbsolute(machine.revoked_at, locale) })
            : machine.last_seen_at === null
              ? t('neverSeen')
              : t('seen', { time: formatRelative(machine.last_seen_at, locale) })}
          {' · '}
          {t('enrolled', { time: formatAbsolute(machine.enrolled_at, locale) })}
          {machine.token === null ? null : ` · ${t('viaToken', { name: machine.token.name })}`}
          {machine.agent_version === null ? null : ` · scriptsh ${machine.agent_version}`}
          {machine.last_address === null ? null : ` · ${machine.last_address}`}
        </p>
        <CopyId value={machine.id} label={copy('machineId')} />
      </header>

      <UnderlineNav aria-label={t('tabs.label')}>
        {MACHINE_TABS.filter((tab) => tab !== 'tools' || editor).map((tab) => (
          <UnderlineNavItem
            key={tab}
            href={routes.fleetMachine(machine.id, { tab: tab === 'overview' ? undefined : tab })}
            selected={selected === tab}
          >
            {t(`tabs.${tab}`)}
          </UnderlineNavItem>
        ))}
      </UnderlineNav>

      {selected === 'overview' ? <MachineHealth machineId={machine.id} /> : null}

      {selected === 'overview' && machine.revoked_at === null ? (
        <MachineLive machineId={machine.id} />
      ) : null}

      {selected === 'overview' ? <AvailabilityStrip machineId={machine.id} /> : null}

      {selected === 'overview' ? <DiskForecast machineId={machine.id} /> : null}

      {selected === 'overview' ? (
        <MachineMetrics
          machineId={machine.id}
          range={range}
          onRangeChange={(next: MetricsRange) =>
            router.replace(
              routes.fleetMachine(machine.id, {
                range: next === DEFAULT_RANGE ? undefined : next,
              }),
            )
          }
        />
      ) : null}

      {selected === 'jobs' ? (
        jobs(machine.id, machine.workspace_id)
      ) : selected === 'recommendations' ? (
        <div data-spotlight="recommendations">
          <MachineRecommendations
            machineId={machine.id}
            workspaceId={machine.workspace_id}
            canEdit={editor}
          />
        </div>
      ) : selected === 'tools' ? (
        <MachineTools machineId={machine.id} facts={machine.facts} />
      ) : selected === 'timeline' ? (
        <MachineTimeline machineId={machine.id} />
      ) : selected === 'inventory' ? (
        <div data-spotlight="inventory">
          <MachineInventory machineId={machine.id} canScan={editor} />
        </div>
      ) : machine.facts === null ? (
        <Flash tone="info">{t('noFacts')}</Flash>
      ) : selected === 'packages' ? (
        <div data-spotlight="packages">
          <PackagesPanel facts={machine.facts} />
        </div>
      ) : selected === 'services' ? (
        <div data-spotlight="services">
          <ServicesPanel facts={machine.facts} />
        </div>
      ) : (
        <>
          <div data-spotlight="playbooks">
            <PlaybooksPanel playbooks={machine.playbooks} />
          </div>
          <div data-spotlight="system">
            <SystemPanel facts={machine.facts} />
          </div>
        </>
      )}

      {selected === 'overview' && admin ? (
        <Manage key={`${machine.name}|${labelsText(machine.labels)}`} machine={machine} />
      ) : null}
    </div>
  )
}

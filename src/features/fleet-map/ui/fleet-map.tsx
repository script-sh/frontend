'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { type MachineSummary, useMachines } from '@/features/fleet'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { Flash } from '@/shared/ui/flash'
import { Segmented } from '@/shared/ui/segmented'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { hexLayout, hexPoints, perRowFor } from '../model/hex'
import {
  bandOf,
  groupMachines,
  intensity,
  labelKeys,
  type MapMetric,
  NO_GROUP,
  shownValue,
} from '../model/map-data'

const RADIUS = 26
const FILTER = {
  page: 1,
  q: undefined,
  selector: undefined,
  status: undefined,
  playbook: undefined,
}

const BAND_VAR = {
  good: 'var(--fgColor-success)',
  warn: 'var(--fgColor-attention)',
  bad: 'var(--fgColor-danger)',
  none: 'var(--bgColor-muted)',
} as const

function fillOf(value: number | null): string {
  const band = bandOf(value)
  if (band === 'none') return BAND_VAR.none
  return `color-mix(in srgb, ${BAND_VAR[band]} ${intensity(value)}%, var(--bgColor-default))`
}

function Group({
  title,
  machines,
  metric,
  onHover,
  onOpen,
}: {
  title: string | null
  machines: readonly MachineSummary[]
  metric: MapMetric
  onHover(machine: MachineSummary | null): void
  onOpen(machine: MachineSummary): void
}): ReactNode {
  const t = useTranslations('fleetMap')
  const grid = hexLayout(machines.length, perRowFor(machines.length), RADIUS)
  return (
    <section className="flex flex-col gap-2">
      {title === null ? null : <h2 className="m-0 text-title-small">{title}</h2>}
      <svg
        viewBox={`0 0 ${grid.width} ${grid.height}`}
        style={{ width: Math.min(grid.width * 1.9, 900), maxWidth: '100%' }}
        role="img"
        aria-label={title ?? t('title')}
      >
        {grid.cells.map((cell) => {
          const machine = machines[cell.index]
          if (machine === undefined) return null
          const value = shownValue(machine, metric)
          return (
            <a
              key={machine.id}
              href={routes.fleetMachine(machine.id)}
              aria-label={`${machine.name} ${value === null ? '' : Math.round(value)}`}
              className="cursor-pointer outline-none focus-visible:[&>polygon]:stroke-[var(--focus-outlineColor)]"
              onMouseEnter={() => onHover(machine)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(machine)}
              onBlur={() => onHover(null)}
              onClick={(event) => {
                event.preventDefault()
                onOpen(machine)
              }}
            >
              <polygon
                points={hexPoints(cell.x, cell.y, RADIUS - 1.5)}
                style={{ fill: fillOf(value) }}
                stroke="var(--borderColor-default)"
                strokeWidth={1.5}
              />
              <text
                x={cell.x}
                y={cell.y + 4}
                textAnchor="middle"
                fontSize={9.5}
                style={{ fill: 'var(--fgColor-default)', pointerEvents: 'none' }}
              >
                {value === null ? '–' : Math.round(value)}
              </text>
            </a>
          )
        })}
      </svg>
    </section>
  )
}

function Card({
  machine,
  metric,
}: {
  machine: MachineSummary | null
  metric: MapMetric
}): ReactNode {
  const t = useTranslations('fleetMap')
  if (machine === null) {
    return <p className="m-0 text-body-small text-fg-muted">{t('hover')}</p>
  }
  const now = machine.metrics_now
  return (
    <div className="flex flex-col gap-0.5 text-body-small">
      <strong className="text-body-medium">{machine.name}</strong>
      <span className="text-fg-muted">
        {machine.os ?? '—'} · {machine.online ? t('online') : t('offline')}
      </span>
      {now === null || !machine.online ? (
        <span>{t('noMetrics')}</span>
      ) : (
        <>
          <span className={metric === 'cpu' ? 'text-weight-medium' : ''}>
            CPU {now.cpu === null ? '—' : `${Math.round(now.cpu)}%`}
          </span>
          <span className={metric === 'memory' ? 'text-weight-medium' : ''}>
            {t('memory')} {now.memory_percent === null ? '—' : `${Math.round(now.memory_percent)}%`}
          </span>
          <span className={metric === 'disk' ? 'text-weight-medium' : ''}>
            {t('disk')}{' '}
            {now.disk_max_percent === null ? '—' : `${Math.round(now.disk_max_percent)}%`}
          </span>
        </>
      )}
    </div>
  )
}

export function FleetMap(): ReactNode {
  const t = useTranslations('fleetMap')
  const router = useRouter()
  const workspaceId = useCurrentWorkspace().current?.id ?? null
  const machines = useMachines(workspaceId, FILTER)
  const [metric, setMetric] = useState<MapMetric>('cpu')
  const [labelKey, setLabelKey] = useState(NO_GROUP)
  const [hovered, setHovered] = useState<MachineSummary | null>(null)
  const items = machines.data?.items ?? []
  const keys = labelKeys(items)
  const groups = groupMachines(items, keys.includes(labelKey) ? labelKey : NO_GROUP)

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label={t('metric')}
          value={metric}
          options={[
            { value: 'cpu', label: 'CPU' },
            { value: 'memory', label: t('memory') },
            { value: 'disk', label: t('disk') },
          ]}
          onChange={(next) => setMetric(next === 'memory' || next === 'disk' ? next : 'cpu')}
        />
        {keys.length > 0 ? (
          <Select
            aria-label={t('groupBy')}
            value={keys.includes(labelKey) ? labelKey : NO_GROUP}
            onChange={(event) => setLabelKey(event.target.value)}
            options={[
              { value: NO_GROUP, label: t('noGroup') },
              ...keys.map((key) => ({ value: key, label: key })),
            ]}
          />
        ) : null}
        <ul className="m-0 flex list-none items-center gap-3 p-0 text-body-small text-fg-muted">
          <li>● {t('legend.good')}</li>
          <li style={{ color: 'var(--fgColor-attention)' }}>● {t('legend.warn')}</li>
          <li style={{ color: 'var(--fgColor-danger)' }}>● {t('legend.bad')}</li>
        </ul>
      </div>
      {machines.isError ? <Flash tone="danger">{t('failed')}</Flash> : null}
      {machines.data === undefined && !machines.isError ? (
        <Skeleton height={240} radius="medium" />
      ) : items.length === 0 ? (
        <Flash tone="info">{t('empty')}</Flash>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <Group
                key={group.key}
                title={
                  labelKey === NO_GROUP || !keys.includes(labelKey)
                    ? null
                    : group.key === NO_GROUP
                      ? t('unlabelled')
                      : `${labelKey}=${group.key}`
                }
                machines={group.machines}
                metric={metric}
                onHover={setHovered}
                onOpen={(machine) => router.push(routes.fleetMachine(machine.id))}
              />
            ))}
          </div>
          <aside className="h-fit rounded-medium border border-border-default p-4 lg:sticky lg:top-6">
            <Card machine={hovered} metric={metric} />
          </aside>
        </div>
      )}
    </div>
  )
}

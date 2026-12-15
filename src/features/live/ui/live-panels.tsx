'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { MetricChart } from '@/features/metrics'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { LiveSample } from '../api/live'
import { heatRows, memoryParts } from '../model/samples'

const COLUMNS = 90
const CELL = 8
const GAP = 1

function Heatmap({ samples }: { samples: readonly LiveSample[] }): ReactNode {
  const t = useTranslations('live')
  const rows = heatRows(samples, COLUMNS)
  const ids = samples.slice(-COLUMNS).map((sample) => sample.id)
  if (rows.length === 0)
    return <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('noCores')}</p>
  const width = COLUMNS * (CELL + GAP)
  const height = rows.length * (CELL + GAP)
  const offset = COLUMNS - (rows[0]?.cells.length ?? 0)
  return (
    <div className="overflow-x-auto px-5 py-4">
      <svg
        role="img"
        aria-label={t('heatmap')}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-3xl"
        style={{ height: Math.min(height * 2, 320) }}
        preserveAspectRatio="none"
      >
        {rows.flatMap((row) =>
          row.cells.map((value, column) =>
            value === null ? null : (
              <rect
                key={`${row.core}-${ids[column]}`}
                x={(column + offset) * (CELL + GAP)}
                y={row.core * (CELL + GAP)}
                width={CELL}
                height={CELL}
                rx={1}
                style={{
                  fill: `color-mix(in srgb, var(--chart-accent) ${Math.round(Math.max(4, Math.min(100, value)))}%, var(--bgColor-muted))`,
                }}
              >
                <title>{`${t('core', { n: row.core })}: ${Math.round(value)}%`}</title>
              </rect>
            ),
          ),
        )}
      </svg>
    </div>
  )
}

const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function Donut({ sample }: { sample: LiveSample }): ReactNode {
  const t = useTranslations('live.memory')
  const parts = memoryParts(sample.metrics)
  if (parts === null) return null
  const total = parts.used + parts.cached + parts.free
  const segments = [
    { key: 'used', value: parts.used, color: 'var(--chart-cat-1)' },
    { key: 'cached', value: parts.cached, color: 'var(--chart-cat-2)' },
    { key: 'free', value: parts.free, color: 'var(--chart-grid)' },
  ] as const
  let offset = 0
  return (
    <div className="flex flex-wrap items-center gap-6 px-5 py-4">
      <svg
        role="img"
        aria-label={t('title')}
        viewBox="0 0 100 100"
        className="h-32 w-32 -rotate-90"
      >
        {segments.map((segment) => {
          const length = (segment.value / total) * CIRCUMFERENCE
          const circle = (
            <circle
              key={segment.key}
              cx={50}
              cy={50}
              r={RADIUS}
              fill="none"
              strokeWidth={14}
              stroke={segment.color}
              strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
              strokeDashoffset={-offset}
            />
          )
          offset += length
          return circle
        })}
      </svg>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-body-small">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            {t(segment.key)}: {(segment.value / 1024).toFixed(1)} GB
          </li>
        ))}
      </ul>
    </div>
  )
}

const percent = (value: number | null): string => (value === null ? '—' : `${Math.round(value)}%`)
const rate = (value: number | null): string => {
  if (value === null) return '—'
  if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB/s`
  if (value >= 1024) return `${Math.round(value / 1024)} KB/s`
  return `${Math.round(value)} B/s`
}

export function LivePanels({ samples }: { samples: readonly LiveSample[] }): ReactNode {
  const t = useTranslations('live')
  const charts = useTranslations('metrics.charts')
  const last = samples[samples.length - 1]
  if (last === undefined) return null
  const rows = samples.map((sample) => ({
    at: sample.at,
    cpu: sample.metrics.cpu_percent_avg,
    rx: sample.metrics.net_rx_bps,
    tx: sample.metrics.net_tx_bps,
    read: sample.metrics.disk_read_bps,
    write: sample.metrics.disk_write_bps,
  }))
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel>
        <PanelHeader title={charts('cpu')} />
        <MetricChart
          title={charts('cpu')}
          rows={rows}
          range="1h"
          seconds
          format={percent}
          domain={[0, 100]}
          series={[{ key: 'cpu', label: charts('average'), color: 'var(--chart-accent)' }]}
        />
      </Panel>
      <Panel>
        <PanelHeader title={t('memory.title')} />
        <Donut sample={last} />
      </Panel>
      <Panel>
        <PanelHeader title={t('cores')} />
        <Heatmap samples={samples} />
      </Panel>
      <Panel>
        <PanelHeader title={charts('network')} />
        <MetricChart
          title={charts('network')}
          rows={rows}
          range="1h"
          seconds
          format={rate}
          series={[
            { key: 'rx', label: charts('received'), color: 'var(--chart-cat-2)' },
            { key: 'tx', label: charts('sent'), color: 'var(--chart-cat-5)' },
          ]}
        />
      </Panel>
      <Panel>
        <PanelHeader title={charts('diskIo')} />
        <MetricChart
          title={charts('diskIo')}
          rows={rows}
          range="1h"
          seconds
          format={rate}
          series={[
            { key: 'read', label: charts('read'), color: 'var(--chart-cat-1)' },
            { key: 'write', label: charts('write'), color: 'var(--chart-cat-3)' },
          ]}
        />
      </Panel>
    </div>
  )
}

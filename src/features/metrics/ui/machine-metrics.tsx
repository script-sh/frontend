'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { StatTile } from '@/shared/ui/chart/stat-tile'
import { Flash } from '@/shared/ui/flash'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import type { MetricsSeries, MetricsSummary } from '../api/metrics'
import type { MetricsRange } from '../model/range'
import {
  formatGigabytes,
  formatLoad,
  formatPercent,
  formatRate,
  latest,
  memoryPercent,
  rowsOf,
  toGigabytes,
} from '../model/series'
import { useMachineMetrics, useMachineMetricsSummary } from '../model/use-metrics'
import { MetricChart } from './metric-chart'
import { RangeSwitch } from './range-switch'

const CPU_KEYS = ['cpu_avg', 'cpu_max'] as const
const MEMORY_KEYS = ['used', 'cached'] as const
const IO_KEYS = ['disk_read_bps', 'disk_write_bps'] as const
const NET_KEYS = ['net_rx_bps', 'net_tx_bps'] as const

function usedPercentOfDisk(series: MetricsSeries): { mount: string; percent: number | null }[] {
  return series.disks.map((disk) => ({
    mount: disk.mount,
    percent: latest(disk.points)?.used_percent ?? null,
  }))
}

function Tiles({
  series,
  summary,
}: {
  series: MetricsSeries
  summary: MetricsSummary | undefined
}): ReactNode {
  const t = useTranslations('metrics.tiles')
  const now = latest(series.points)
  const disks = usedPercentOfDisk(series)
  const diskPeak = disks.reduce<number | null>(
    (peak, disk) => (disk.percent === null ? peak : Math.max(peak ?? 0, disk.percent)),
    null,
  )
  const cpu = summary?.metrics.cpu
  const memory = summary?.metrics.memory
  const load = summary?.metrics.load1
  const rx = now?.net_rx_bps ?? null
  const tx = now?.net_tx_bps ?? null
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      <StatTile
        label={t('cpu')}
        value={formatPercent(now?.cpu_avg ?? null)}
        detail={
          cpu === undefined
            ? undefined
            : t('avgPeak', { avg: formatPercent(cpu.avg), peak: formatPercent(cpu.max) })
        }
      />
      <StatTile
        label={t('memory')}
        value={formatPercent(now === null ? null : memoryPercent(now))}
        detail={
          memory === undefined
            ? undefined
            : t('avgPeak', { avg: formatPercent(memory.avg), peak: formatPercent(memory.max) })
        }
      />
      <StatTile label={t('swap')} value={formatGigabytes(now?.swap_used_mb ?? null)} />
      <StatTile
        label={t('load')}
        value={formatLoad(now?.load1 ?? null)}
        detail={load === undefined ? undefined : t('avg', { avg: formatLoad(load.avg) })}
      />
      <StatTile label={t('disk')} value={formatPercent(diskPeak)} />
      <StatTile
        label={t('network')}
        value={formatRate(rx === null && tx === null ? null : (rx ?? 0) + (tx ?? 0))}
        detail={t('rxTx', { rx: formatRate(rx), tx: formatRate(tx) })}
      />
    </div>
  )
}

function DiskBars({ series }: { series: MetricsSeries }): ReactNode {
  const t = useTranslations('metrics')
  const disks = usedPercentOfDisk(series).filter(
    (disk): disk is { mount: string; percent: number } => disk.percent !== null,
  )
  if (disks.length === 0) return null
  return (
    <Panel>
      <PanelHeader title={t('disks.title')} />
      <ul className="m-0 flex list-none flex-col gap-3 px-5 py-4">
        {disks.map((disk) => (
          <li key={disk.mount} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-body-small">
              <span className="font-mono text-fg-default">{disk.mount}</span>
              <span className="text-fg-muted">{formatPercent(disk.percent)}</span>
            </div>
            <meter
              className="sr-only"
              aria-label={disk.mount}
              min={0}
              max={100}
              value={disk.percent}
            />
            <div
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-full bg-[var(--bgColor-accent-muted)]"
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(disk.percent, 100)}%`,
                  backgroundColor:
                    disk.percent >= 90
                      ? 'var(--chart-critical)'
                      : disk.percent >= 75
                        ? 'var(--fgColor-attention)'
                        : 'var(--chart-accent)',
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Charts({ series, range }: { series: MetricsSeries; range: MetricsRange }): ReactNode {
  const t = useTranslations('metrics.charts')
  const cpuRows = rowsOf(series.points, CPU_KEYS, (v) => ({
    cpu_avg: v.cpu_avg ?? null,
    cpu_max: v.cpu_max ?? null,
  }))
  const memoryRows = rowsOf(series.points, MEMORY_KEYS, (v) => ({
    used: toGigabytes(v.mem_used_mb),
    cached: toGigabytes(v.mem_cached_mb),
  }))
  const ioRows = rowsOf(series.points, IO_KEYS, (v) => ({
    disk_read_bps: v.disk_read_bps ?? null,
    disk_write_bps: v.disk_write_bps ?? null,
  }))
  const netRows = rowsOf(series.points, NET_KEYS, (v) => ({
    net_rx_bps: v.net_rx_bps ?? null,
    net_tx_bps: v.net_tx_bps ?? null,
  }))
  const gigabytes = (value: number | null): string =>
    value === null ? '—' : `${value.toFixed(value >= 10 ? 0 : 1)} GB`

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel>
        <PanelHeader title={t('cpu')} />
        <MetricChart
          title={t('cpu')}
          rows={cpuRows}
          range={range}
          format={formatPercent}
          domain={[0, 100]}
          series={[
            { key: 'cpu_max', label: t('peak'), color: 'var(--chart-neutral)', fillOpacity: 0.1 },
            { key: 'cpu_avg', label: t('average'), color: 'var(--chart-accent)' },
          ]}
        />
      </Panel>
      <Panel>
        <PanelHeader title={t('memory')} />
        <MetricChart
          title={t('memory')}
          rows={memoryRows}
          range={range}
          format={gigabytes}
          stacked
          series={[
            { key: 'used', label: t('used'), color: 'var(--chart-cat-1)', fillOpacity: 0.3 },
            { key: 'cached', label: t('cached'), color: 'var(--chart-cat-2)', fillOpacity: 0.2 },
          ]}
        />
      </Panel>
      <Panel>
        <PanelHeader title={t('diskIo')} />
        <MetricChart
          title={t('diskIo')}
          rows={ioRows}
          range={range}
          format={formatRate}
          series={[
            { key: 'disk_read_bps', label: t('read'), color: 'var(--chart-cat-1)' },
            { key: 'disk_write_bps', label: t('write'), color: 'var(--chart-cat-3)' },
          ]}
        />
      </Panel>
      <Panel>
        <PanelHeader title={t('network')} />
        <MetricChart
          title={t('network')}
          rows={netRows}
          range={range}
          format={formatRate}
          series={[
            { key: 'net_rx_bps', label: t('received'), color: 'var(--chart-cat-2)' },
            { key: 'net_tx_bps', label: t('sent'), color: 'var(--chart-cat-5)' },
          ]}
        />
      </Panel>
    </div>
  )
}

export function MachineMetrics({
  machineId,
  range,
  onRangeChange,
}: {
  machineId: string
  range: MetricsRange
  onRangeChange(next: MetricsRange): void
}): ReactNode {
  const t = useTranslations('metrics')
  const series = useMachineMetrics(machineId, range)
  const summary = useMachineMetricsSummary(machineId, range)

  return (
    <div className="flex flex-col gap-4" data-spotlight="metrics">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-title-small">{t('title')}</h2>
        <RangeSwitch value={range} onChange={onRangeChange} />
      </div>
      {series.error !== null && series.data === undefined ? (
        <Flash tone="danger">{t('failed')}</Flash>
      ) : series.data === undefined ? (
        <Skeleton height={240} radius="medium" />
      ) : series.data.points.every((point) => point.values === null) ? (
        <Flash tone="info">{t('empty')}</Flash>
      ) : (
        <>
          <Tiles series={series.data} summary={summary.data} />
          <Charts series={series.data} range={range} />
          <DiskBars series={series.data} />
        </>
      )}
    </div>
  )
}

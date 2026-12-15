'use client'

import { useLocale } from 'next-intl'
import type { ReactElement, ReactNode } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { MetricsRange } from '../model/range'
import type { ChartRow } from '../model/series'

export type ChartSeries = {
  key: string
  label: string
  color: string
  fillOpacity?: number
}

export type MetricChartProps = {
  title: string
  rows: readonly ChartRow[]
  series: readonly ChartSeries[]
  range: MetricsRange
  format(value: number | null): string
  stacked?: boolean
  domain?: [number, number | 'auto']
  seconds?: boolean
}

const HEIGHT = 200
const TICK = { fill: 'var(--fgColor-muted)', fontSize: 11 }
const TOOLTIP_BOX = {
  background: 'var(--bgColor-default)',
  border: '1px solid var(--borderColor-default)',
  borderRadius: 8,
  fontSize: 12,
  color: 'var(--fgColor-default)',
}

function timeFormatter(
  range: MetricsRange,
  locale: string,
  seconds: boolean,
): (at: number) => string {
  const options: Intl.DateTimeFormatOptions =
    range === '7d' || range === '30d'
      ? { month: 'short', day: 'numeric' }
      : seconds
        ? { hour: '2-digit', minute: '2-digit', second: '2-digit' }
        : { hour: '2-digit', minute: '2-digit' }
  const formatter = new Intl.DateTimeFormat(locale, options)
  return (at) => formatter.format(new Date(at))
}

function plot({
  rows,
  series,
  range,
  locale,
  format,
  stacked,
  domain,
  seconds = false,
}: MetricChartProps & { locale: string }): ReactElement {
  const formatTime = timeFormatter(range, locale, seconds)
  const tooltipTime = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: seconds ? 'medium' : 'short',
  })
  return (
    <AreaChart data={[...rows]} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
      <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
      <XAxis
        dataKey="at"
        type="number"
        scale="time"
        domain={['dataMin', 'dataMax']}
        tick={TICK}
        tickFormatter={formatTime}
        stroke="var(--chart-axis)"
        minTickGap={48}
      />
      <YAxis
        tick={TICK}
        tickFormatter={(value: number) => format(value)}
        stroke="var(--chart-axis)"
        width={64}
        domain={domain ?? [0, 'auto']}
      />
      <Tooltip
        isAnimationActive={false}
        contentStyle={TOOLTIP_BOX}
        labelFormatter={(at) => tooltipTime.format(new Date(Number(at)))}
        formatter={(value, name) => [format(typeof value === 'number' ? value : null), name]}
      />
      {series.map((item) => (
        <Area
          key={item.key}
          dataKey={item.key}
          name={item.label}
          type="monotone"
          stroke={item.color}
          fill={item.color}
          fillOpacity={item.fillOpacity ?? 0.14}
          strokeWidth={1.5}
          dot={false}
          connectNulls={false}
          isAnimationActive={false}
          {...(stacked === true ? { stackId: 'stack' } : {})}
        />
      ))}
    </AreaChart>
  )
}

function Legend({ series }: { series: readonly ChartSeries[] }): ReactNode {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-body-small text-fg-muted">
      {series.map((item) => (
        <li key={item.key} className="inline-flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden="true">
            <rect width="10" height="10" rx="2" fill={item.color} />
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  )
}

export function MetricChart(props: MetricChartProps): ReactNode {
  const locale = useLocale()
  return (
    <div className="flex flex-col gap-2 px-5 py-4">
      <Legend series={props.series} />
      <div role="img" aria-label={props.title} style={{ height: HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          {plot({ ...props, locale })}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

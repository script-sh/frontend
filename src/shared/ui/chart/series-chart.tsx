'use client'

import { type ReactElement, type ReactNode, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useReducedMotion } from '@/shared/lib/use-reduced-motion'
import { DataTable } from './data-table'

export type SeriesChartKind = 'bar' | 'line' | 'area' | 'pie'

export type SeriesChartProps = {
  kind: SeriesChartKind
  title: string
  unit: string | null
  x: readonly string[]
  series: readonly { name: string; values: readonly number[] }[]
  caption: ReactNode
  showTableLabel: string
  hideTableLabel: string
  categoryHeader: string
}

const PALETTE_SIZE = 6
const HEIGHT = 260

const TICK = { fill: 'var(--fgColor-muted)', fontSize: 11 }
const TOOLTIP_BOX = {
  background: 'var(--bgColor-default)',
  border: '1px solid var(--borderColor-default)',
  borderRadius: 8,
  fontSize: 12,
  color: 'var(--fgColor-default)',
}
const TOOLTIP_TEXT = { color: 'var(--fgColor-default)' }

function colorOf(index: number): string {
  return `var(--chart-cat-${(index % PALETTE_SIZE) + 1})`
}

function Legend({ entries }: { entries: readonly string[] }): ReactNode {
  const items = entries.map((name, index) => ({ name, index }))
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-body-small text-fg-muted">
      {items.map((item) => (
        <li key={`${item.index}:${item.name}`} className="inline-flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden="true">
            <rect width="10" height="10" rx="2" fill={colorOf(item.index)} />
          </svg>
          {item.name}
        </li>
      ))}
    </ul>
  )
}

function plot({
  kind,
  unit,
  x,
  series,
  animate,
}: Pick<SeriesChartProps, 'kind' | 'unit' | 'x' | 'series'> & { animate: boolean }): ReactElement {
  const suffix = unit === null || unit === '' ? '' : ` ${unit}`
  const tooltip = (
    <Tooltip
      isAnimationActive={false}
      contentStyle={TOOLTIP_BOX}
      labelStyle={TOOLTIP_TEXT}
      itemStyle={TOOLTIP_TEXT}
      cursor={{ fill: 'var(--chart-grid)', stroke: 'var(--chart-axis)' }}
      formatter={(value) => `${value}${suffix}`}
    />
  )

  if (kind === 'pie') {
    const values = series[0]?.values ?? []
    const slices = x.map((name, index) => ({
      name,
      value: values[index] ?? 0,
      key: `${index}:${name}`,
      color: colorOf(index),
    }))
    return (
      <PieChart>
        {tooltip}
        <Pie
          data={slices}
          dataKey="value"
          nameKey="name"
          innerRadius="45%"
          outerRadius="80%"
          stroke="var(--bgColor-default)"
          isAnimationActive={animate}
        >
          {slices.map((slice) => (
            <Cell key={slice.key} fill={slice.color} />
          ))}
        </Pie>
      </PieChart>
    )
  }

  const data = x.map((label, index) => {
    const point: Record<string, string | number> = { x: label }
    series.forEach((item, position) => {
      point[`s${position}`] = item.values[index] ?? 0
    })
    return point
  })
  const common = { data, margin: { top: 8, right: 8, bottom: 0, left: 0 } }
  const axes = (
    <>
      <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
      <XAxis
        dataKey="x"
        tick={TICK}
        tickLine={false}
        axisLine={{ stroke: 'var(--chart-axis)' }}
        interval="preserveStartEnd"
      />
      <YAxis
        tick={TICK}
        tickLine={false}
        axisLine={false}
        width="auto"
        tickFormatter={(value) => String(value)}
      />
      {tooltip}
    </>
  )
  const entries = series.map((item, index) => ({ item, key: `s${index}`, color: colorOf(index) }))

  if (kind === 'bar') {
    return (
      <BarChart {...common}>
        {axes}
        {entries.map(({ item, key, color }) => (
          <Bar
            key={key}
            dataKey={key}
            name={item.name}
            fill={color}
            radius={[4, 4, 0, 0]}
            isAnimationActive={animate}
          />
        ))}
      </BarChart>
    )
  }
  if (kind === 'line') {
    return (
      <LineChart {...common}>
        {axes}
        {entries.map(({ item, key, color }) => (
          <Line
            key={key}
            dataKey={key}
            name={item.name}
            stroke={color}
            strokeWidth={2}
            dot={x.length <= 40}
            isAnimationActive={animate}
          />
        ))}
      </LineChart>
    )
  }
  return (
    <AreaChart {...common}>
      {axes}
      {entries.map(({ item, key, color }) => (
        <Area
          key={key}
          dataKey={key}
          name={item.name}
          stroke={color}
          fill={color}
          fillOpacity={0.18}
          strokeWidth={2}
          isAnimationActive={animate}
        />
      ))}
    </AreaChart>
  )
}

export function SeriesChart({
  kind,
  title,
  unit,
  x,
  series,
  caption,
  showTableLabel,
  hideTableLabel,
  categoryHeader,
}: SeriesChartProps): ReactNode {
  const [table, setTable] = useState(false)
  const reduced = useReducedMotion()
  const legend = kind === 'pie' ? x : series.length >= 2 ? series.map((item) => item.name) : []
  const columns = [categoryHeader, ...series.map((item) => item.name)]
  const rows = x.map((label, index) => [label, ...series.map((item) => item.values[index] ?? 0)])

  return (
    <figure className="m-0 flex flex-col gap-2 rounded-large border border-border-default p-4">
      <figcaption className="text-body-medium text-weight-semibold text-fg-default">
        {title}
        {unit === null || unit === '' ? null : (
          <span className="text-weight-normal text-fg-muted">{` · ${unit}`}</span>
        )}
      </figcaption>
      {table ? (
        <DataTable title={title} columns={columns} rows={rows} />
      ) : (
        <>
          {legend.length === 0 ? null : <Legend entries={legend} />}
          <div role="img" aria-label={title} className="w-full" style={{ height: HEIGHT }}>
            <ResponsiveContainer width="100%" height="100%">
              {plot({ kind, unit, x, series, animate: !reduced })}
            </ResponsiveContainer>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-body-small text-fg-subtle">{caption}</p>
        <button
          type="button"
          aria-pressed={table}
          onClick={() => setTable((value) => !value)}
          className="cursor-pointer border-0 bg-transparent p-0 text-body-small text-fg-accent hover:underline"
        >
          {table ? hideTableLabel : showTableLabel}
        </button>
      </div>
    </figure>
  )
}

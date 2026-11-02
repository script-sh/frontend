'use client'

import { type ReactNode, useState } from 'react'

export type ChartSeries = { id: string; label: string; color: string }
export type ChartColumn = { key: string; label: string; values: Record<string, number> }

export type ColumnChartProps = {
  title: string
  series: readonly ChartSeries[]
  columns: readonly ChartColumn[]
  labelEvery: number
  totalLabel: string
  showTableLabel: string
  hideTableLabel: string
  columnHeader: string
}

const WIDTH = 640
const HEIGHT = 180
const LEFT = 32
const BOTTOM = 22
const TOP = 8
const BAR_MAX = 24
const GAP = 2
const RADIUS = 4

function niceStep(max: number): number {
  if (max <= 4) return 1
  const rough = max / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const scaled = rough / power
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10
  return nice * power
}

function total(column: ChartColumn, series: readonly ChartSeries[]): number {
  return series.reduce((sum, item) => sum + (column.values[item.id] ?? 0), 0)
}

function roundedTop(x: number, y: number, width: number, height: number): string {
  const r = Math.min(RADIUS, width / 2, height)
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`
}

export function ColumnChart({
  title,
  series,
  columns,
  labelEvery,
  totalLabel,
  showTableLabel,
  hideTableLabel,
  columnHeader,
}: ColumnChartProps): ReactNode {
  const [active, setActive] = useState<number | null>(null)
  const [table, setTable] = useState(false)

  const maxTotal = Math.max(0, ...columns.map((column) => total(column, series)))
  const step = niceStep(maxTotal)
  const top = Math.max(step, Math.ceil(maxTotal / step) * step)
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const plotWidth = WIDTH - LEFT
  const plotHeight = HEIGHT - BOTTOM - TOP
  const slot = plotWidth / Math.max(columns.length, 1)
  const bar = Math.min(BAR_MAX, Math.max(4, slot * 0.6))
  const y = (value: number) => TOP + plotHeight - (value / top) * plotHeight
  const focused = active === null ? undefined : columns[active]

  return (
    <figure className="m-0 flex flex-col gap-3">
      {series.length >= 2 ? (
        <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-body-small text-fg-muted">
          {series.map((item) => (
            <li key={item.id} className="inline-flex items-center gap-1.5">
              <svg width="10" height="10" aria-hidden="true">
                <rect width="10" height="10" rx="2" fill={item.color} />
              </svg>
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}
      {table ? (
        <table className="w-full border-collapse text-body-small">
          <thead>
            <tr className="text-left text-fg-muted">
              <th className="py-1 pr-4 font-normal">{columnHeader}</th>
              {series.map((item) => (
                <th key={item.id} className="py-1 pr-4 text-right font-normal">
                  {item.label}
                </th>
              ))}
              <th className="py-1 text-right font-normal">{totalLabel}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {columns.map((column) => (
              <tr key={column.key} className="border-border-muted border-t">
                <td className="py-1 pr-4 text-fg-default">{column.label}</td>
                {series.map((item) => (
                  <td key={item.id} className="py-1 pr-4 text-right text-fg-default">
                    {column.values[item.id] ?? 0}
                  </td>
                ))}
                <td className="py-1 text-right text-fg-default">{total(column, series)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="block h-auto w-full overflow-visible"
            aria-hidden="true"
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={LEFT}
                  x2={WIDTH}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={tick === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text
                  x={LEFT - 8}
                  y={y(tick)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-[var(--fgColor-muted)] text-[11px] tabular-nums"
                >
                  {tick}
                </text>
              </g>
            ))}
            {columns.map((column, index) => {
              const center = LEFT + slot * index + slot / 2
              const x = center - bar / 2
              let base = 0
              const parts = series
                .map((item) => ({ item, value: column.values[item.id] ?? 0 }))
                .filter((part) => part.value > 0)
              return (
                <g key={column.key}>
                  <rect
                    x={LEFT + slot * index}
                    y={TOP}
                    width={slot}
                    height={plotHeight}
                    fill={active === index ? 'var(--chart-grid)' : 'transparent'}
                  />
                  {parts.map((part, partIndex) => {
                    const bottom = y(base)
                    base += part.value
                    const upper = y(base)
                    const gap = partIndex === 0 ? 0 : GAP
                    const height = Math.max(bottom - upper - gap, 1)
                    const isTop = partIndex === parts.length - 1
                    return isTop ? (
                      <path
                        key={part.item.id}
                        d={roundedTop(x, upper, bar, height)}
                        fill={part.item.color}
                      />
                    ) : (
                      <rect
                        key={part.item.id}
                        x={x}
                        y={upper}
                        width={bar}
                        height={height}
                        fill={part.item.color}
                      />
                    )
                  })}
                  {(columns.length - 1 - index) % labelEvery === 0 ? (
                    <text
                      x={center}
                      y={HEIGHT - 4}
                      textAnchor="middle"
                      className="fill-[var(--fgColor-muted)] text-[11px]"
                    >
                      {column.label}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </svg>
          <ul aria-label={title} className="absolute inset-0 m-0 list-none p-0">
            {columns.map((column, index) => (
              <li
                key={column.key}
                className="absolute top-0"
                style={{
                  left: `${((LEFT + slot * index) / WIDTH) * 100}%`,
                  width: `${(slot / WIDTH) * 100}%`,
                  height: `${((TOP + plotHeight) / HEIGHT) * 100}%`,
                }}
              >
                <button
                  type="button"
                  aria-label={`${column.label}: ${series
                    .map((item) => `${item.label} ${column.values[item.id] ?? 0}`)
                    .join(', ')}`}
                  onPointerEnter={() => setActive(index)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  className="block h-full w-full cursor-default rounded-small outline-none focus-visible:ring-2 focus-visible:ring-[var(--borderColor-accent-emphasis)]"
                />
              </li>
            ))}
          </ul>
          {focused === undefined || active === null ? null : (
            <div
              role="status"
              className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-medium border border-border-default bg-overlay px-3 py-2 text-body-small shadow-[var(--shadow-floating-small)]"
              style={{ left: `${((LEFT + slot * active + slot / 2) / WIDTH) * 100}%` }}
            >
              <div className="mb-1 text-fg-muted">{focused.label}</div>
              {series.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <svg width="12" height="2" aria-hidden="true">
                    <rect width="12" height="2" fill={item.color} />
                  </svg>
                  <span className="text-fg-default text-weight-semibold tabular-nums">
                    {focused.values[item.id] ?? 0}
                  </span>
                  <span className="text-fg-muted">{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={() => setTable((value) => !value)}
        className="self-start text-body-small text-fg-accent hover:underline"
      >
        {table ? hideTableLabel : showTableLabel}
      </button>
    </figure>
  )
}

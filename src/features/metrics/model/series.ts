import type { MetricPoint, MetricValues } from '../api/metrics'

export type ChartRow = Record<string, number | null>

const MB_PER_GB = 1024

export function rowsOf(
  points: readonly MetricPoint[],
  keys: readonly string[],
  derive: (values: MetricValues) => ChartRow,
): ChartRow[] {
  return points.map((point) => {
    const row: ChartRow = { at: Date.parse(point.at) }
    const derived = point.values === null ? {} : derive(point.values)
    for (const key of keys) row[key] = derived[key] ?? null
    return row
  })
}

function numberOr(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function toGigabytes(megabytes: number | null | undefined): number | null {
  const value = numberOr(megabytes)
  return value === null ? null : value / MB_PER_GB
}

export function memoryPercent(values: MetricValues): number | null {
  const used = numberOr(values.mem_used_mb)
  const total = numberOr(values.mem_total_mb)
  return used === null || total === null || total === 0 ? null : (used / total) * 100
}

export function latest(points: readonly MetricPoint[]): MetricValues | null {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const values = points[index]?.values
    if (values !== null && values !== undefined) return values
  }
  return null
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}%`
}

export function formatRate(bytesPerSecond: number | null): string {
  if (bytesPerSecond === null) return '—'
  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s']
  let value = bytesPerSecond
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const digits = value >= 100 || unit === 0 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${units[unit]}`
}

export function formatGigabytes(megabytes: number | null): string {
  const value = toGigabytes(megabytes)
  return value === null ? '—' : `${value.toFixed(value >= 10 ? 0 : 1)} GB`
}

export function formatLoad(value: number | null): string {
  return value === null ? '—' : value.toFixed(2)
}

export type SparkSegment = { x: number; y: number }[]

export function sparkSegments(
  values: readonly (number | null)[],
  ceiling: number,
  width: number,
  height: number,
): SparkSegment[] {
  if (values.length < 2) return []
  const step = width / (values.length - 1)
  const segments: SparkSegment[] = []
  let open: SparkSegment = []
  values.forEach((value, index) => {
    if (value === null) {
      if (open.length > 0) segments.push(open)
      open = []
      return
    }
    const clamped = Math.min(Math.max(value, 0), ceiling)
    open.push({ x: index * step, y: height - (clamped / ceiling) * height })
  })
  if (open.length > 0) segments.push(open)
  return segments
}

export function sparkCeiling(
  metric: 'cpu' | 'memory' | 'net' | 'disk_io',
  values: readonly (number | null)[],
): number {
  if (metric === 'cpu' || metric === 'memory') return 100
  const peak = Math.max(0, ...values.filter((value): value is number => value !== null))
  return peak === 0 ? 1 : peak
}

export const METRIC_RANGES = ['1h', '6h', '24h', '7d', '30d'] as const

export type MetricsRange = (typeof METRIC_RANGES)[number]

export const DEFAULT_RANGE: MetricsRange = '24h'

export function parseRange(value: string | null): MetricsRange {
  return METRIC_RANGES.find((range) => range === value) ?? DEFAULT_RANGE
}

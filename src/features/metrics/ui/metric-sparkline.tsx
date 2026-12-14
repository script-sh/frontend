import type { ReactNode } from 'react'
import type { SparklineMetric } from '../api/metrics'
import { sparkCeiling, sparkSegments } from '../model/series'

const WIDTH = 100
const HEIGHT = 28

export function MetricSparkline({
  values,
  metric,
  label,
}: {
  values: readonly (number | null)[]
  metric: SparklineMetric
  label: string
}): ReactNode {
  const segments = sparkSegments(values, sparkCeiling(metric, values), WIDTH, HEIGHT)
  if (segments.length === 0) return <span className="text-body-small text-fg-subtle">—</span>
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className="h-7 w-full"
    >
      {segments.map((segment) => (
        <polyline
          key={`${segment[0]?.x ?? 0}`}
          points={segment.map((point) => `${point.x},${point.y}`).join(' ')}
          fill="none"
          stroke="var(--chart-accent)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

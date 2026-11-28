import type { ReactNode } from 'react'

export function Sparkline({
  values,
  label,
  color = 'var(--chart-accent)',
}: {
  values: readonly number[]
  label: string
  color?: string
}): ReactNode {
  if (values.length < 2) return null
  const max = Math.max(1, ...values)
  const step = 100 / (values.length - 1)
  const points = values.map((value, index) => `${index * step},${28 - (value / max) * 26}`)
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className="h-8 w-full"
    >
      <polygon points={`0,30 ${points.join(' ')} 100,30`} fill={color} opacity="0.12" />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  )
}

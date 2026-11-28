import type { ReactNode } from 'react'
import type { CompositionPart } from './composition-bar'

const RADIUS = 15.9155
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function Donut({
  title,
  parts,
  center,
}: {
  title: string
  parts: readonly CompositionPart[]
  center?: ReactNode
}): ReactNode {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  let offset = 0
  return (
    <figure aria-label={title} className="m-0 flex items-center gap-5">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r={RADIUS}
            fill="none"
            stroke="var(--chart-grid)"
            strokeWidth="4"
          />
          {total === 0
            ? null
            : parts.map((part) => {
                const length = (part.value / total) * CIRCUMFERENCE
                const dash = `${Math.max(0, length - 0.6)} ${CIRCUMFERENCE}`
                const circle = (
                  <circle
                    key={part.key}
                    cx="18"
                    cy="18"
                    r={RADIUS}
                    fill="none"
                    stroke={part.color}
                    strokeWidth="4"
                    strokeDasharray={dash}
                    strokeDashoffset={-offset}
                  >
                    <title>{`${part.label}: ${part.value}`}</title>
                  </circle>
                )
                offset += length
                return circle
              })}
        </svg>
        {center === undefined ? null : (
          <span className="absolute inset-0 flex flex-col items-center justify-center text-title-small tabular-nums">
            {center}
          </span>
        )}
      </div>
      <figcaption className="flex min-w-0 flex-col gap-1.5 text-body-small">
        {parts.map((part) => (
          <span key={part.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: part.color }}
            />
            <span className="truncate text-fg-default">{part.label}</span>
            <span className="ml-auto pl-2 text-fg-muted tabular-nums">{part.value}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

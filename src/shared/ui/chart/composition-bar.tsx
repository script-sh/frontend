import type { ReactNode } from 'react'
import { Tooltip } from '../tooltip'

export type CompositionPart = { key: string; label: string; value: number; color: string }

export function CompositionBar({
  title,
  parts,
  legend = true,
}: {
  title: string
  parts: readonly CompositionPart[]
  legend?: boolean
}): ReactNode {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  if (total === 0) return null
  return (
    <figure aria-label={title} className="m-0 flex flex-col gap-2">
      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full">
        {parts.map((part) => (
          <Tooltip key={part.key} label={`${part.label} · ${part.value}`}>
            <span
              className="h-full min-w-1 transition-opacity duration-[var(--duration-fast)] hover:opacity-80"
              style={{ flexGrow: part.value, backgroundColor: part.color }}
            />
          </Tooltip>
        ))}
      </div>
      {legend ? (
        <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-body-small text-fg-muted">
          {parts.map((part) => (
            <span key={part.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: part.color }}
              />
              {part.label}
              <span className="text-fg-subtle tabular-nums">{part.value}</span>
            </span>
          ))}
        </figcaption>
      ) : null}
    </figure>
  )
}

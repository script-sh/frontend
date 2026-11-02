import type { ReactNode } from 'react'

export type BarListRow = { key: string; label: ReactNode; value: number; valueLabel: string }

export type BarListProps = { title: string; rows: readonly BarListRow[] }

export function BarList({ title, rows }: BarListProps): ReactNode {
  const max = Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul aria-label={title} className="m-0 flex list-none flex-col gap-2.5 p-0">
      {rows.map((row) => (
        <li
          key={row.key}
          className="grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)] items-center gap-3 text-body-small"
        >
          <span className="truncate text-fg-default">{row.label}</span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-3 rounded-r-[4px] bg-[var(--chart-accent)]"
              style={{ width: `${(row.value / max) * 100}%`, minWidth: 4 }}
            />
            <span className="shrink-0 text-fg-muted tabular-nums">{row.valueLabel}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

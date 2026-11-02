import type { ReactNode } from 'react'

export type StatTileProps = {
  label: string
  value: ReactNode
  detail?: ReactNode
}

export function StatTile({ label, value, detail }: StatTileProps): ReactNode {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-large border border-border-default bg-default px-4 py-3">
      <span className="text-body-small text-fg-muted">{label}</span>
      <span className="truncate text-title-medium text-fg-default text-weight-semibold">
        {value}
      </span>
      {detail ? <span className="truncate text-body-small text-fg-subtle">{detail}</span> : null}
    </div>
  )
}

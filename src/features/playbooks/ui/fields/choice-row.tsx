import type { ReactNode } from 'react'
import { Segmented } from '@/shared/ui/segmented'

export function ChoiceRow<T extends string>({
  label,
  value,
  options,
  error,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  error: string | undefined
  onChange(value: T): void
}): ReactNode {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-28 text-body-medium text-weight-medium text-fg-default">{label}</span>
        <Segmented label={label} value={value} options={options} onChange={onChange} />
      </div>
      {error === undefined ? null : (
        <p role="alert" className="m-0 text-body-small text-fg-danger">
          {error}
        </p>
      )}
    </div>
  )
}

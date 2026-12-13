import type { ReactNode } from 'react'
import { HelpTip } from '@/shared/ui/help-tip'

export function AiSection({
  id,
  icon,
  title,
  caption,
  help,
  helpLabel,
  actions,
  children,
}: {
  id: string
  icon: ReactNode
  title: string
  caption: string
  help: string
  helpLabel: string
  actions?: ReactNode
  children: ReactNode
}): ReactNode {
  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-large border border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent"
        >
          {icon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5">
            <h2 id={`${id}-heading`} className="m-0 text-title-small">
              {title}
            </h2>
            <HelpTip label={helpLabel}>{help}</HelpTip>
          </span>
          <span className="truncate text-body-small text-fg-muted">{caption}</span>
        </div>
        {actions === undefined ? null : (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        )}
      </header>
      {children}
    </section>
  )
}

export function AiList({ label, children }: { label?: string; children: ReactNode }): ReactNode {
  return (
    <ul
      aria-label={label}
      className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] overflow-hidden rounded-large border border-border-default bg-default p-0"
    >
      {children}
    </ul>
  )
}

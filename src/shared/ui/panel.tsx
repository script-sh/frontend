import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type PanelProps = ComponentProps<'section'> & {
  as?: 'section' | 'div'
  tone?: 'default' | 'danger'
}

export type PanelHeaderProps = {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

export type PanelRowProps = ComponentProps<'div'> & { align?: 'start' | 'center' }

export function Panel({
  as = 'section',
  tone = 'default',
  className,
  ...props
}: PanelProps): ReactNode {
  const classes = cn(
    'rounded-large bg-muted',
    tone === 'danger' ? 'bg-[var(--bgColor-danger-muted)]' : null,
    className,
  )

  if (as === 'div') {
    return <div className={classes} {...(props as ComponentProps<'div'>)} />
  }

  return <section className={classes} {...props} />
}

export function PanelHeader({ title, description, actions }: PanelHeaderProps): ReactNode {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-border-muted bg-muted px-4 py-3">
      <div>
        <h2 className="text-title-small">{title}</h2>
        {description ? <p className="mt-1 text-body-small text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function PanelRow({ align = 'center', className, ...props }: PanelRowProps): ReactNode {
  return (
    <div
      className={cn(
        'flex justify-between gap-4 px-4 py-3',
        align === 'start' ? 'items-start' : 'items-center',
        className,
      )}
      {...props}
    />
  )
}

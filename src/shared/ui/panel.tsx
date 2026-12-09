'use client'

import { type ComponentProps, createContext, type ReactNode, useContext } from 'react'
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

const EmbeddedContext = createContext(false)

export function EmbeddedPanels({ children }: { children: ReactNode }): ReactNode {
  return <EmbeddedContext.Provider value>{children}</EmbeddedContext.Provider>
}

export function useEmbedded(): boolean {
  return useContext(EmbeddedContext)
}

export function Panel({
  as = 'section',
  tone = 'default',
  className,
  ...props
}: PanelProps): ReactNode {
  const embedded = useContext(EmbeddedContext)
  const classes = embedded
    ? cn(tone === 'danger' ? 'rounded-large bg-[var(--bgColor-danger-muted)]' : null, className)
    : cn(
        'rounded-large border border-border-default bg-default shadow-[var(--shadow-resting-medium)]',
        tone === 'danger'
          ? 'border-[var(--borderColor-danger-muted)] bg-[var(--bgColor-danger-muted)]'
          : null,
        className,
      )

  if (as === 'div') {
    return <div className={classes} {...(props as ComponentProps<'div'>)} />
  }

  return <section className={classes} {...props} />
}

export function PanelHeader({ title, description, actions }: PanelHeaderProps): ReactNode {
  const embedded = useContext(EmbeddedContext)
  if (embedded) {
    return actions ? (
      <header className="flex items-center justify-end gap-2 px-5 pt-3">{actions}</header>
    ) : null
  }
  return (
    <header className="flex items-start justify-between gap-4 border-border-muted border-b px-5 py-4">
      <div>
        <h2 className="m-0 text-title-small">{title}</h2>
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
        'flex justify-between gap-4 px-5 py-4',
        align === 'start' ? 'items-start' : 'items-center',
        className,
      )}
      {...props}
    />
  )
}

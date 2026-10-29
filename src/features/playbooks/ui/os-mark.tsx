import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconServer } from '@/shared/ui/icon'
import { asOsTarget, osTargetLabel } from '../model/os-target'

const OS_COLOR = {
  ubuntu: 'var(--os-ubuntu)',
  debian: 'var(--os-debian)',
  alpine: 'var(--os-alpine)',
} as const

export function osColor(os: string): string {
  const target = asOsTarget(os)
  return target === null ? 'var(--fgColor-subtle)' : OS_COLOR[target]
}

export function OsMark({ os, className }: { os: string; className?: string }): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-border-default bg-neutral-muted py-px pr-2 pl-1.5 text-body-small text-fg-muted text-weight-medium',
        className,
      )}
    >
      <span style={{ color: osColor(os) }} className="inline-flex">
        <IconServer />
      </span>
      {osTargetLabel(os)}
    </span>
  )
}

export function OsDot({ os }: { os: string }): ReactNode {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ backgroundColor: osColor(os) }}
    />
  )
}

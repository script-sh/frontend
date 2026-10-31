import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconServer } from '@/shared/ui/icon'
import { asOsTarget, targetsLabel } from '../model/os-target'

const OS_COLOR = {
  ubuntu: 'var(--os-ubuntu)',
  debian: 'var(--os-debian)',
  alpine: 'var(--os-alpine)',
} as const

export function osColor(targets: readonly string[]): string {
  const [only] = targets
  const target = targets.length === 1 && only !== undefined ? asOsTarget(only) : null
  return target === null ? 'var(--fgColor-subtle)' : OS_COLOR[target]
}

export function OsMark({
  targets,
  className,
}: {
  targets: readonly string[]
  className?: string
}): ReactNode {
  const t = useTranslations('playbooks')
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-border-default bg-neutral-muted py-px pr-2 pl-1.5 text-body-small text-fg-muted text-weight-medium',
        className,
      )}
    >
      <span style={{ color: osColor(targets) }} className="inline-flex">
        <IconServer />
      </span>
      {targetsLabel(targets, t('anyLinux'))}
    </span>
  )
}

export function OsDot({ targets }: { targets: readonly string[] }): ReactNode {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ backgroundColor: osColor(targets) }}
    />
  )
}

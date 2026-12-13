import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { identiconCells } from '@/shared/lib/identicon'

const MARK_COLOR_VAR: readonly string[] = [
  'var(--avatar-1)',
  'var(--avatar-2)',
  'var(--avatar-3)',
  'var(--avatar-4)',
  'var(--avatar-5)',
  'var(--avatar-6)',
  'var(--avatar-7)',
  'var(--avatar-8)',
]

const SIZE_CLASSES = {
  tiny: 'size-3.5 rounded-small text-[9px]',
  small: 'size-5 rounded-medium text-body-small',
  medium: 'size-7 rounded-medium text-body-medium',
} as const

export function NamespaceMark({
  seed,
  label,
  size,
}: {
  seed: string
  label: string
  size: keyof typeof SIZE_CLASSES
}): ReactNode {
  const { colorIndex } = identiconCells(seed)
  const initial = Array.from(label.trim())[0]?.toUpperCase() ?? '·'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center text-fg-onEmphasis text-weight-semibold',
        SIZE_CLASSES[size],
      )}
      style={{ backgroundColor: MARK_COLOR_VAR[colorIndex] ?? MARK_COLOR_VAR[0] }}
    >
      {initial}
    </span>
  )
}

export function TeamMark({
  seed,
  label,
  organization,
  size,
}: {
  seed: string
  label: string
  organization: { id: string; name: string } | null
  size: 'small' | 'medium'
}): ReactNode {
  if (organization === null) return <NamespaceMark seed={seed} label={label} size={size} />
  return (
    <span className="relative inline-flex shrink-0">
      <NamespaceMark seed={seed} label={label} size={size} />
      <span className="absolute -right-1 -bottom-1 rounded-small bg-default p-px">
        <NamespaceMark seed={organization.id} label={organization.name} size="tiny" />
      </span>
    </span>
  )
}

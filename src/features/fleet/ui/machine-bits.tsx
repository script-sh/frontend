import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

export function OnlineDot({ online, revoked }: { online: boolean; revoked: boolean }): ReactNode {
  const t = useTranslations('fleet.status')
  const colour = revoked
    ? 'var(--fgColor-danger)'
    : online
      ? 'var(--fgColor-success)'
      : 'var(--fgColor-subtle)'
  const label = revoked ? t('revoked') : online ? t('online') : t('offline')
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ backgroundColor: colour }}
    />
  )
}

export function LabelChips({ labels }: { labels: Record<string, string> }): ReactNode {
  const entries = Object.entries(labels)
  if (entries.length === 0) return null
  return (
    <span className="flex flex-wrap gap-1">
      {entries.map(([key, value]) => (
        <span
          key={key}
          className="rounded-full border border-border-default bg-neutral-muted px-2 py-px font-mono text-body-small text-fg-muted"
        >
          {key}={value}
        </span>
      ))}
    </span>
  )
}

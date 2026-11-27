import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { CopyButton, type CopyTone } from './copy-button'

export type CopyBlockProps = {
  value: string
  label: string
  layout?: 'wrap' | 'scroll'
}

export function CopyBlock({ value, label, layout = 'wrap' }: CopyBlockProps): ReactNode {
  return (
    <div
      className="flex items-start gap-2 rounded-medium border py-1.5 pr-1.5 pl-3 font-mono text-[13px]"
      style={{
        backgroundColor: 'var(--terminal-bgColor)',
        borderColor: 'var(--terminal-borderColor)',
        color: 'var(--terminal-fgColor)',
      }}
    >
      <pre
        className={cn(
          'm-0 min-w-0 flex-1 py-1 font-mono leading-5',
          layout === 'wrap' ? 'whitespace-pre-wrap break-all' : 'overflow-x-auto whitespace-pre',
        )}
      >
        {value}
      </pre>
      <CopyButton value={value} label={label} tone="terminal" />
    </div>
  )
}

export function CopyText({
  value,
  label,
  className,
}: {
  value: string
  label: string
  className?: string
}): ReactNode {
  return (
    <span className={cn('inline-flex min-w-0 max-w-full items-center gap-1', className)}>
      <code className="min-w-0 break-all font-mono">{value}</code>
      <CopyButton value={value} label={label} feedbackSide="end" className="-my-1" />
    </span>
  )
}

export function CopyCorner({
  value,
  label,
  tone = 'surface',
  children,
}: {
  value: string
  label: string
  tone?: CopyTone
  children: ReactNode
}): ReactNode {
  return (
    <div className="relative">
      {children}
      <CopyButton value={value} label={label} tone={tone} className="absolute top-1.5 right-1.5" />
    </div>
  )
}

export function CopyId({ value, label }: { value: string; label: string }): ReactNode {
  const t = useTranslations('common.copy')
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-2 text-body-small text-fg-muted">
      <span>{t('id')}</span>
      <CopyText value={value} label={label} />
    </p>
  )
}

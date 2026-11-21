'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'

export function CardPanel({
  title,
  badges,
  children,
}: {
  title: ReactNode
  badges?: ReactNode
  children?: ReactNode
}): ReactNode {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-large border border-border-default bg-default p-4 text-body-medium shadow-[var(--shadow-resting-medium)]">
      <header className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 break-words text-title-small">{title}</span>
        {badges}
      </header>
      {children}
    </article>
  )
}

export function CardUnavailable({ error }: { error: unknown }): ReactNode {
  const t = useTranslations('common.cards')
  const status = ApiError.is(error) ? error.status : null
  return (
    <p className="m-0 text-body-small text-fg-muted">
      {status === 403 ? t('forbidden') : status === 404 ? t('notFound') : t('failed')}
    </p>
  )
}

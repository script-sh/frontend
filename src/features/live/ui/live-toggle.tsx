'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import type { LiveStatus } from '../model/use-live'

export function LiveToggle({
  on,
  status,
  onToggle,
}: {
  on: boolean
  status: LiveStatus
  onToggle(): void
}): ReactNode {
  const t = useTranslations('live')
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="small"
        variant={on ? 'primary' : 'default'}
        onClick={onToggle}
        aria-pressed={on}
      >
        {on ? (
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 animate-pulse rounded-full bg-current"
            />
            {t('badge')}
          </span>
        ) : (
          t('watch')
        )}
      </Button>
      {on && status === 'connecting' ? (
        <span className="text-body-small text-fg-muted">{t('connecting')}</span>
      ) : null}
      {on && status === 'waiting' ? <Flash tone="info">{t('waiting')}</Flash> : null}
      {on && status === 'limited' ? <Flash tone="warning">{t('limited')}</Flash> : null}
      {on && status === 'unavailable' ? <Flash tone="danger">{t('unavailable')}</Flash> : null}
    </div>
  )
}

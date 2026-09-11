'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Spinner } from '@/shared/ui/spinner'

export type TokenResultPhase = 'pending' | 'success' | 'invalid' | 'error'

export function TokenResult({
  phase,
  tone,
  children,
  onRetry,
}: {
  phase: TokenResultPhase
  tone?: 'success' | 'danger' | 'warning'
  children?: ReactNode
  onRetry?: () => void
}): ReactNode {
  const t = useTranslations()

  if (phase === 'pending') {
    return (
      <div className="flex justify-center py-8">
        <Spinner size={32} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Flash tone={tone ?? 'danger'}>{children}</Flash>
      {phase === 'error' && onRetry ? (
        <Button type="button" variant="default" onClick={onRetry}>
          {t('errors.tryAgain')}
        </Button>
      ) : null}
    </div>
  )
}

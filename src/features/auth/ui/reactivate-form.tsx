'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Link } from '@/shared/ui/link'
import { postConfirmReactivation } from '../api/confirm-reactivation'
import { tokenSchema } from '../model/schemas'
import { useTokenConfirmation } from '../model/use-token-confirmation'
import { AuthCard } from './auth-card'
import { TokenResult } from './token-result'

export function ReactivateForm(): ReactNode {
  const t = useTranslations()
  const searchParams = useSearchParams()

  const parsedToken = tokenSchema.safeParse(searchParams.get('token') ?? '')
  const token = parsedToken.success ? parsedToken.data : null

  const state = useTokenConfirmation({ token, submit: postConfirmReactivation })

  const isPending = token !== null && (state.phase === 'idle' || state.phase === 'submitting')
  const showInvalid = token === null || state.phase === 'invalid'

  if (isPending) {
    return (
      <AuthCard title={t('auth.reactivate.title')}>
        <TokenResult phase="pending" />
      </AuthCard>
    )
  }

  if (showInvalid) {
    return (
      <AuthCard title={t('auth.reactivate.invalidHeading')}>
        <TokenResult phase="invalid" tone="danger">
          {t('errors.invalid_reactivation_token')}
        </TokenResult>
        <div className="mt-4 flex justify-center">
          <Link href={routes.login()} variant="accent">
            {t('common.signIn')}
          </Link>
        </div>
      </AuthCard>
    )
  }

  if (state.phase === 'error') {
    return (
      <AuthCard title={t('errors.boundaryTitle')}>
        <TokenResult phase="error" onRetry={state.retry}>
          {translateKey(t, errorCopyKey(state.error, 'generic'))}
        </TokenResult>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('auth.reactivate.successHeading')}>
      <TokenResult phase="success" tone="success">
        {t('auth.reactivate.success')}
      </TokenResult>
      <div className="mt-4 flex justify-center">
        <Link href={routes.login()} variant="accent">
          {t('common.signIn')}
        </Link>
      </div>
    </AuthCard>
  )
}

'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Link } from '@/shared/ui/link'
import { postConfirmVerification } from '../api/confirm-verification'
import { postRequestVerification } from '../api/request-verification'
import { tokenSchema } from '../model/schemas'
import { useTokenConfirmation } from '../model/use-token-confirmation'
import { AuthCard } from './auth-card'
import { TokenResult } from './token-result'

export function VerifyEmailForm(): ReactNode {
  const t = useTranslations()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const session = useSession()

  const parsedToken = tokenSchema.safeParse(searchParams.get('token') ?? '')
  const token = parsedToken.success ? parsedToken.data : null

  const state = useTokenConfirmation({ token, submit: postConfirmVerification })

  const [resent, setResent] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendError, setResendError] = useState<ApiError | null>(null)

  useEffect(() => {
    if (state.phase === 'success' && session.status === 'authenticated') {
      queryClient.invalidateQueries({ queryKey: queryKeys.session })
    }
  }, [state.phase, session.status, queryClient])

  async function handleResend(): Promise<void> {
    setResending(true)
    setResendError(null)
    try {
      await postRequestVerification()
      setResent(true)
    } catch (cause) {
      setResendError(ApiError.is(cause) ? cause : normalizeThrown(cause))
    } finally {
      setResending(false)
    }
  }

  const isPending = token !== null && (state.phase === 'idle' || state.phase === 'submitting')
  const showInvalid = token === null || state.phase === 'invalid'

  if (isPending) {
    return (
      <AuthCard title={t('auth.verify.title')}>
        <TokenResult phase="pending" />
      </AuthCard>
    )
  }

  if (showInvalid) {
    return (
      <AuthCard title={t('auth.verify.invalidHeading')}>
        <TokenResult phase="invalid" tone="danger">
          {t('errors.invalid_verification_token')}
        </TokenResult>
        {session.status === 'authenticated' ? (
          <div className="mt-4 flex flex-col items-center gap-2">
            {resent ? (
              <p className="text-body-small text-fg-success">{t('auth.verify.resendSent')}</p>
            ) : (
              <Button type="button" variant="default" loading={resending} onClick={handleResend}>
                {t('auth.verify.resend')}
              </Button>
            )}
            {resendError ? (
              <p className="text-body-small text-fg-danger">
                {translateKey(t, errorCopyKey(resendError, 'generic'))}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            <p className="text-body-small text-fg-muted">{t('auth.verify.signInToResend')}</p>
            <Link href={routes.login()} variant="accent">
              {t('common.signIn')}
            </Link>
          </div>
        )}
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
    <AuthCard title={t('auth.verify.successHeading')}>
      <TokenResult phase="success" tone="success">
        {t('auth.verify.success')}
      </TokenResult>
      <p className="mt-3 text-center text-body-small text-fg-muted">
        {t('auth.verify.firstVerification')}
      </p>
      <div className="mt-4 flex justify-center">
        {session.status === 'authenticated' ? (
          <Link href={routes.settings()} variant="accent">
            {t('auth.verify.goToSettings')}
          </Link>
        ) : (
          <Link href={routes.login()} variant="accent">
            {t('common.signIn')}
          </Link>
        )}
      </div>
    </AuthCard>
  )
}

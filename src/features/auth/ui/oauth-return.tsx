'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Spinner } from '@/shared/ui/spinner'
import { type OAuthProvider, postOAuthCallback, postOAuthLink } from '../api/oauth'
import { isMfaChallenge, type MfaChallengeResponse } from '../api/types'
import { type PendingOAuth, takePendingOAuth } from '../model/oauth-return'
import { completeAuthentication } from '../model/session-sync'
import { AuthCard } from './auth-card'
import { MfaStep } from './mfa-step'
import { PROVIDER_NAME } from './provider-icon'
import { ResendVerification } from './resend-verification'

type Outcome =
  | { kind: 'working' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; error: ApiError }
  | { kind: 'challenge'; challenge: MfaChallengeResponse }

function asApiError(cause: unknown): ApiError {
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

const LOST = new ApiError({ status: 401, code: 'oauth_state_invalid', message: '' })

export function OAuthReturn({ provider }: { provider: OAuthProvider }): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const started = useRef(false)
  const [pending, setPending] = useState<PendingOAuth | null>(null)
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'working' })

  useEffect(() => {
    if (started.current) return
    started.current = true
    const remembered = takePendingOAuth(provider)
    setPending(remembered)
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    if (searchParams.get('error') !== null) {
      setOutcome({ kind: 'cancelled' })
      return
    }
    if (code === null || state === null || remembered === null) {
      setOutcome({ kind: 'failed', error: LOST })
      return
    }
    const finish = async (): Promise<void> => {
      if (remembered.intent === 'link') {
        await postOAuthLink(provider, code, state)
        await queryClient.invalidateQueries({ queryKey: queryKeys.identities })
        router.replace(routes.settings())
        return
      }
      const response = await postOAuthCallback(provider, code, state)
      if (isMfaChallenge(response)) {
        setOutcome({ kind: 'challenge', challenge: response })
        return
      }
      await completeAuthentication(response, queryClient)
      router.replace(remembered.next ?? routes.home())
    }
    finish().catch((cause: unknown) => setOutcome({ kind: 'failed', error: asApiError(cause) }))
  }, [provider, searchParams, queryClient, router])

  if (outcome.kind === 'challenge') {
    return (
      <MfaStep
        challenge={outcome.challenge}
        next={pending?.next ?? null}
        onRestart={() => router.replace(routes.login())}
      />
    )
  }

  const backToSettings = pending?.intent === 'link'
  const back = backToSettings ? routes.settings() : routes.login()
  const name = PROVIDER_NAME[provider]

  return (
    <AuthCard title={t('auth.oauth.returnTitle', { provider: name })}>
      {outcome.kind === 'working' ? (
        <div className="flex items-center gap-3 text-body-medium text-fg-muted" aria-live="polite">
          <Spinner />
          {t('auth.oauth.working', { provider: name })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Flash tone={outcome.kind === 'cancelled' ? 'info' : 'danger'}>
            {outcome.kind === 'cancelled'
              ? t('auth.oauth.cancelled', { provider: name })
              : translateKey(
                  t,
                  errorCopyKey(outcome.error, 'oauth'),
                  errorFlashValues(outcome.error, locale),
                )}
          </Flash>
          {outcome.kind === 'failed' && outcome.error.code === 'email_unverified' ? (
            <ResendVerification />
          ) : null}
          <Link href={back} variant="accent">
            {backToSettings ? t('auth.oauth.backToSettings') : t('auth.oauth.backToSignIn')}
          </Link>
        </div>
      )}
    </AuthCard>
  )
}

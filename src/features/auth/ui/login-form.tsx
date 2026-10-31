'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { useSession } from '@/features/session'
import type { LoginNotice } from '@/shared/config/routes'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { safeNext } from '@/shared/lib/safe-next'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { PasswordInput } from '@/shared/ui/password-input'
import { fieldErrorProps } from '../model/translate-field-error'
import { useLogin } from '../model/use-login'
import { AuthCard } from './auth-card'
import { MfaStep } from './mfa-step'
import { OAuthButtons } from './oauth-buttons'

const NOTICE_TONE: Record<LoginNotice, 'success' | 'info' | 'warning'> = {
  'password-changed': 'success',
  deactivated: 'info',
  'session-ended': 'warning',
}

const NOTICE_KEY: Record<LoginNotice, string> = {
  'password-changed': 'auth.notice.passwordChanged',
  deactivated: 'auth.notice.deactivated',
  'session-ended': 'auth.notice.sessionEnded',
}

function parseNotice(value: string | null): LoginNotice | null {
  if (value === 'password-changed' || value === 'deactivated' || value === 'session-ended') {
    return value
  }
  return null
}

export function LoginForm(): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const session = useSession()

  const next = safeNext(searchParams.get('next'))
  const notice = parseNotice(searchParams.get('notice'))

  const { form, onSubmit, isLocked, isPending, formError, challenge, leaveChallenge } =
    useLogin(next)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (session.status === 'authenticated') {
      router.replace(next ?? routes.home())
    }
  }, [session.status, next, router])

  if (challenge !== null) {
    return (
      <MfaStep
        challenge={challenge}
        next={next}
        onRestart={(wasExpired) => {
          setExpired(wasExpired)
          leaveChallenge()
        }}
      />
    )
  }

  return (
    <AuthCard title={t('auth.login.heading')} subtitle={t('auth.login.lead')}>
      {expired ? <Flash tone="warning">{t('errors.mfa_challenge_expired')}</Flash> : null}
      {notice && session.status === 'anonymous' ? (
        <Flash tone={NOTICE_TONE[notice]}>{translateKey(t, NOTICE_KEY[notice])}</Flash>
      ) : null}

      <OAuthButtons next={next} />

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
        <Field
          label={t('auth.login.emailLabel')}
          {...fieldErrorProps(t, form.formState.errors.email)}
        >
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            {...form.register('email')}
          />
        </Field>
        <Field
          label={t('auth.login.passwordLabel')}
          {...fieldErrorProps(t, form.formState.errors.password)}
        >
          <PasswordInput autoComplete="current-password" {...form.register('password')} />
        </Field>

        {formError ? (
          <Flash tone="danger">
            {translateKey(
              t,
              errorCopyKey(formError, 'credentials'),
              errorFlashValues(formError, locale),
            )}
          </Flash>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="large"
          fullWidth
          loading={isPending}
          disabled={isLocked}
        >
          {t('common.signIn')}
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-center gap-2 text-body-small">
        <Link href={routes.loginCode(next ? { next } : undefined)} variant="accent">
          {t('auth.login.useCode')}
        </Link>
        <Link href={routes.forgotPassword()} variant="muted">
          {t('auth.login.forgotPassword')}
        </Link>
        <p className="text-fg-muted">
          {t('auth.login.noAccount')}{' '}
          <Link href={routes.signup()} variant="accent">
            {t('auth.login.signUpLink')}
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}

'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { useSession } from '@/features/session'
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
import { LOGIN_CODE_LENGTH } from '../model/login-code'
import { fieldErrorProps } from '../model/translate-field-error'
import { useLoginCode } from '../model/use-login-code'
import { AuthCard } from './auth-card'
import { MfaStep } from './mfa-step'

export function LoginCodeForm(): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const session = useSession()
  const next = safeNext(searchParams.get('next'))
  const view = useLoginCode(next)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (session.status === 'authenticated') {
      router.replace(next ?? routes.home())
    }
  }, [session.status, next, router])

  const errorFlash = view.formError ? (
    <Flash tone="danger">
      {translateKey(
        t,
        errorCopyKey(view.formError, view.step === 'code' ? 'login-code' : 'generic'),
        errorFlashValues(view.formError, locale),
      )}
    </Flash>
  ) : null

  const passwordLink = (
    <div className="mt-6 flex justify-center text-body-small">
      <Link href={routes.login(next ? { next } : undefined)} variant="muted">
        {t('auth.code.usePassword')}
      </Link>
    </div>
  )

  if (view.challenge !== null) {
    return (
      <MfaStep
        challenge={view.challenge}
        next={next}
        onRestart={(wasExpired) => {
          setExpired(wasExpired)
          view.leaveChallenge()
        }}
      />
    )
  }

  if (view.step === 'email') {
    return (
      <AuthCard title={t('auth.code.title')} subtitle={t('auth.code.subtitle')}>
        {expired ? <Flash tone="warning">{t('errors.mfa_challenge_expired')}</Flash> : null}
        <form key="email" onSubmit={view.requestCode} noValidate className="flex flex-col gap-2">
          <Field
            label={t('auth.login.emailLabel')}
            {...fieldErrorProps(t, view.form.formState.errors.email)}
          >
            <Input
              type="email"
              autoComplete="email"
              inputMode="email"
              autoFocus
              {...view.form.register('email')}
            />
          </Field>
          {errorFlash}
          <Button
            type="submit"
            variant="primary"
            size="large"
            fullWidth
            loading={view.requesting}
            disabled={view.requestLocked}
          >
            {t('auth.code.send')}
          </Button>
        </form>
        {passwordLink}
      </AuthCard>
    )
  }

  const onVerify = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    view.verify()
  }

  return (
    <AuthCard title={t('auth.code.enterTitle')}>
      <form key="code" onSubmit={onVerify} noValidate className="flex flex-col gap-2">
        <p className="m-0 text-body-medium text-fg-muted">
          {t('auth.code.sentTo', { email: view.email })}
        </p>
        <Field label={t('auth.code.codeLabel')} description={t('auth.code.codeHint')}>
          <Input
            value={view.code}
            onChange={(event) => view.setCode(event.target.value)}
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={LOGIN_CODE_LENGTH + 8}
            autoFocus
            className="font-mono tracking-[0.3em]"
          />
        </Field>
        <p className="m-0 text-body-small text-fg-muted">{t('auth.code.firstVerification')}</p>
        {errorFlash}
        <Button
          type="submit"
          variant="primary"
          size="large"
          fullWidth
          loading={view.verifying}
          disabled={!view.canVerify}
        >
          {t('common.signIn')}
        </Button>
      </form>
      <div className="mt-6 flex flex-col items-center gap-2 text-body-small">
        <Button type="button" variant="invisible" disabled={!view.canResend} onClick={view.resend}>
          {view.resendIn > 0
            ? t('auth.code.resendIn', { seconds: view.resendIn })
            : t('auth.code.resend')}
        </Button>
        <Button type="button" variant="invisible" onClick={view.changeEmail}>
          {t('auth.code.changeEmail')}
        </Button>
      </div>
      {passwordLink}
    </AuthCard>
  )
}

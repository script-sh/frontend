'use client'

import { useLocale, useTranslations } from 'next-intl'
import {
  type ChangeEvent,
  type FocusEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { PasswordInput } from '@/shared/ui/password-input'
import { postCheckEmail } from '../api/check-email'
import { looseEmailForCheck } from '../model/schemas'
import { fieldErrorProps } from '../model/translate-field-error'
import { useSignup } from '../model/use-signup'
import { AuthCard } from './auth-card'
import { OAuthButtons } from './oauth-buttons'

export function SignupForm(): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const session = useSession()

  const { form, onSubmit, isPending, formError } = useSignup()

  const [emailExists, setEmailExists] = useState(false)
  const emailCheckCache = useRef(new Map<string, boolean>())

  const emailField = form.register('email')
  const usernameField = form.register('username')

  useEffect(() => {
    if (session.status === 'authenticated') {
      router.replace(routes.home())
    }
  }, [session.status, router])

  async function checkEmailAvailability(): Promise<void> {
    const raw = form.getValues('email')
    const normalized = looseEmailForCheck(raw)
    if (normalized === null) {
      setEmailExists(false)
      return
    }
    const cached = emailCheckCache.current.get(normalized)
    if (cached !== undefined) {
      setEmailExists(cached)
      return
    }
    const result = await postCheckEmail(normalized).catch(() => null)
    if (result === null) return
    emailCheckCache.current.set(normalized, result.exists)
    setEmailExists(result.exists)
  }

  function handleEmailChange(event: ChangeEvent<HTMLInputElement>): void {
    setEmailExists(false)
    emailField.onChange(event)
  }

  function handleEmailBlur(event: FocusEvent<HTMLInputElement>): void {
    void emailField.onBlur(event)
    void checkEmailAvailability()
  }

  function handleUsernameChange(event: ChangeEvent<HTMLInputElement>): void {
    const input = event.target
    const caret = input.selectionStart
    input.value = input.value.toLowerCase()
    if (caret !== null) input.setSelectionRange(caret, caret)
    usernameField.onChange(event)
  }

  return (
    <AuthCard title={t('auth.signupSubtitle')} subtitle={t('auth.signup.lead')}>
      <OAuthButtons next={null} />

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
        <div>
          <Field
            label={t('auth.signup.emailLabel')}
            {...fieldErrorProps(t, form.formState.errors.email)}
          >
            <Input
              type="email"
              autoComplete="email"
              inputMode="email"
              autoFocus
              {...emailField}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
            />
          </Field>
          {emailExists ? (
            <p className="mt-1 text-body-small text-fg-muted">
              {t('auth.signup.emailExists')}{' '}
              <Link href={routes.login()} variant="accent">
                {t('common.signIn')}
              </Link>
            </p>
          ) : null}
        </div>

        <Field
          label={t('auth.signup.passwordLabel')}
          {...fieldErrorProps(t, form.formState.errors.password)}
        >
          <PasswordInput autoComplete="new-password" showByteCount {...form.register('password')} />
        </Field>

        <Field
          label={t('auth.signup.usernameLabel')}
          {...fieldErrorProps(t, form.formState.errors.username)}
        >
          <Input autoComplete="username" {...usernameField} onChange={handleUsernameChange} />
        </Field>

        {formError ? (
          <Flash tone="danger">
            {translateKey(
              t,
              errorCopyKey(formError, 'generic'),
              errorFlashValues(formError, locale),
            )}
          </Flash>
        ) : null}

        <Button type="submit" variant="primary" size="large" fullWidth loading={isPending}>
          {t('auth.signup.submit')}
        </Button>
      </form>

      <div className="mt-6 flex justify-center text-body-small">
        <p className="text-fg-muted">
          {t('auth.signup.haveAccount')}{' '}
          <Link href={routes.login()} variant="accent">
            {t('auth.signup.signInLink')}
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}

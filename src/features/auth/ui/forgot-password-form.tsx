'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { postForgotPassword } from '../api/forgot-password'
import { type ForgotPasswordSchema, forgotPasswordSchema } from '../model/schemas'
import { fieldErrorProps } from '../model/translate-field-error'
import { AuthCard } from './auth-card'

export function ForgotPasswordForm(): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<ApiError | null>(null)

  const form = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { email: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ForgotPasswordSchema) => postForgotPassword(values.email),
    onMutate: () => setFormError(null),
    onSuccess: () => setSent(true),
    onError: (cause) => {
      setFormError(ApiError.is(cause) ? cause : normalizeThrown(cause))
    },
  })

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values))

  if (sent) {
    return (
      <AuthCard title={t('auth.forgot.sentHeading')}>
        <Flash tone="info">{t('auth.forgot.sent')}</Flash>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button type="button" variant="default" onClick={() => setSent(false)}>
            {t('auth.forgot.tryDifferent')}
          </Button>
          <Link href={routes.login()} variant="muted">
            {t('auth.forgot.backToLogin')}
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('auth.forgot.title')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field
          label={t('auth.forgot.emailLabel')}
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

        {formError ? (
          <Flash tone="danger">
            {translateKey(
              t,
              errorCopyKey(formError, 'generic'),
              errorFlashValues(formError, locale),
            )}
          </Flash>
        ) : null}

        <Button type="submit" variant="primary" size="large" fullWidth loading={mutation.isPending}>
          {t('auth.forgot.submit')}
        </Button>
      </form>

      <div className="mt-6 flex justify-center">
        <Link href={routes.login()} variant="muted">
          {t('auth.forgot.backToLogin')}
        </Link>
      </div>
    </AuthCard>
  )
}

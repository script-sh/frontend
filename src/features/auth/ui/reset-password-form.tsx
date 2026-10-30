'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { accessTokenStore } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { PasswordInput } from '@/shared/ui/password-input'
import { postResetPassword } from '../api/reset-password'
import { applyFieldErrors } from '../model/field-errors'
import { type ResetPasswordSchema, resetPasswordSchema, tokenSchema } from '../model/schemas'
import { fieldErrorProps } from '../model/translate-field-error'
import { AuthCard } from './auth-card'

const ALLOWED_FIELDS = ['newPassword'] as const

export function ResetPasswordForm(): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()

  const parsedToken = tokenSchema.safeParse(searchParams.get('token') ?? '')
  const token = parsedToken.success ? parsedToken.data : null

  const [succeeded, setSucceeded] = useState(false)
  const [tokenInvalid, setTokenInvalid] = useState(false)
  const [formError, setFormError] = useState<ApiError | null>(null)
  const [showRetryNote, setShowRetryNote] = useState(false)

  const form = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { newPassword: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ResetPasswordSchema) => {
      if (token === null) return Promise.reject(new Error('unreachable: token missing'))
      return postResetPassword({ token, newPassword: values.newPassword })
    },
    onMutate: () => {
      setFormError(null)
      setShowRetryNote(false)
    },
    onSuccess: () => {
      accessTokenStore.clear()
      queryClient.clear()
      setSucceeded(true)
    },
    onError: (cause) => {
      const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
      if (error.code === 'invalid_reset_token') {
        setTokenInvalid(true)
        return
      }
      setShowRetryNote(error.status === 422)
      const { handled } = applyFieldErrors(error, form.setError, ALLOWED_FIELDS)
      setFormError(handled ? null : error)
    },
  })

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values))

  const showInvalid = token === null || tokenInvalid

  if (showInvalid) {
    return (
      <AuthCard title={t('auth.reset.invalidHeading')}>
        <Flash tone="danger">{t('errors.invalid_reset_token')}</Flash>
        <div className="mt-6 flex justify-center">
          <Link href={routes.forgotPassword()} variant="accent">
            {t('auth.reset.requestNewLink')}
          </Link>
        </div>
      </AuthCard>
    )
  }

  if (succeeded) {
    return (
      <AuthCard title={t('auth.reset.successHeading')}>
        <Flash tone="success">{t('auth.reset.success')}</Flash>
        <div className="mt-6 flex justify-center">
          <Link href={routes.login()} variant="accent">
            {t('common.signIn')}
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('auth.reset.title')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
        <Field
          label={t('auth.reset.passwordLabel')}
          {...fieldErrorProps(t, form.formState.errors.newPassword)}
        >
          <PasswordInput
            autoComplete="new-password"
            showByteCount
            {...form.register('newPassword')}
          />
        </Field>

        {showRetryNote ? (
          <p className="text-body-small text-fg-muted">{t('auth.reset.retrySameLink')}</p>
        ) : null}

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
          {t('auth.reset.submit')}
        </Button>
      </form>
    </AuthCard>
  )
}

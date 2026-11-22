'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import type { UserResponse } from '@/features/session'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { PasswordInput } from '@/shared/ui/password-input'
import { getMfaStatus } from '../api/mfa'
import { postProofCodeRequest } from '../api/sign-in-methods'
import { asApiError, type ProofGate } from '../model/use-proof-gate'

function OpenProofDialog({ gate, user }: { gate: ProofGate; user: UserResponse }): ReactNode {
  const t = useTranslations('account.proof')
  const root = useTranslations()
  const locale = useLocale()
  const mfa = useQuery({ queryKey: queryKeys.mfa, queryFn: getMfaStatus })
  const [value, setValue] = useState('')
  const [sent, setSent] = useState(false)
  const emailCode = useMutation({
    mutationFn: () => postProofCodeRequest(user.email),
    onSuccess: () => setSent(true),
  })

  const withPassword = user.has_password
  const twoFactor = mfa.data?.enabled === true
  const asksForCode = !withPassword && (twoFactor || sent)
  const trimmed = value.trim()
  const ready = trimmed !== '' && (withPassword || asksForCode)

  const wrong: ApiError | null = gate.error?.code === 'invalid_credentials' ? gate.error : null
  const other: ApiError | null =
    gate.error !== null && wrong === null
      ? gate.error
      : emailCode.error === null
        ? null
        : asApiError(emailCode.error)

  const submit = (): void => {
    if (!ready) return
    gate.submit(withPassword ? { password: value } : { code: trimmed })
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    submit()
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) gate.cancel()
      }}
      title={t('title')}
      description={withPassword ? t('passwordBody') : twoFactor ? t('appBody') : t('emailBody')}
      confirmLabel={t('confirm')}
      cancelLabel={root('common.cancel')}
      tone="default"
      busy={gate.submitting}
      confirmDisabled={!ready}
      onConfirm={submit}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {withPassword ? (
          <Field label={t('passwordLabel')} error={wrong === null ? undefined : t('wrongPassword')}>
            <PasswordInput
              value={value}
              autoComplete="current-password"
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>
        ) : asksForCode ? (
          <>
            {sent ? (
              <p className="m-0 text-body-small text-fg-muted">
                {t('codeSent', { email: user.email })}
              </p>
            ) : null}
            <Field
              label={twoFactor ? t('appCodeLabel') : t('emailCodeLabel')}
              error={wrong === null ? undefined : t('wrongCode')}
            >
              <Input
                value={value}
                autoComplete="one-time-code"
                spellCheck={false}
                maxLength={32}
                monospace
                onChange={(event) => setValue(event.target.value)}
              />
            </Field>
          </>
        ) : (
          <div>
            <Button loading={emailCode.isPending} onClick={() => emailCode.mutate()}>
              {t('emailMeCode')}
            </Button>
          </div>
        )}
        {other === null ? null : (
          <p className="m-0 text-body-small text-fg-danger" role="alert">
            {translateKey(root, errorCopyKey(other, 'generic'), errorFlashValues(other, locale))}
          </p>
        )}
      </form>
    </ConfirmDialog>
  )
}

export function ProofDialog({ gate, user }: { gate: ProofGate; user: UserResponse }): ReactNode {
  return gate.open ? <OpenProofDialog gate={gate} user={user} /> : null
}

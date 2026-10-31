'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FormEvent, ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import type { MfaChallengeResponse } from '../api/types'
import { useMfaStep } from '../model/use-mfa-step'
import { AuthCard } from './auth-card'

export function MfaStep({
  challenge,
  next,
  onRestart,
}: {
  challenge: MfaChallengeResponse
  next: Href | null
  onRestart(expired: boolean): void
}): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const view = useMfaStep(challenge, next, () => onRestart(true))

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    view.submit()
  }

  return (
    <AuthCard title={t('auth.mfa.heading')} subtitle={t('auth.mfa.lead')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-2">
        <Field label={t('auth.mfa.codeLabel')} description={t('auth.mfa.codeHint')}>
          <Input
            value={view.code}
            onChange={(event) => view.setCode(event.target.value)}
            autoComplete="one-time-code"
            autoFocus
            spellCheck={false}
            maxLength={32}
            monospace
          />
        </Field>
        {view.error ? (
          <Flash tone="danger">
            {translateKey(t, errorCopyKey(view.error, 'mfa'), errorFlashValues(view.error, locale))}
          </Flash>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="large"
          fullWidth
          loading={view.pending}
          disabled={!view.canSubmit}
        >
          {t('auth.mfa.submit')}
        </Button>
      </form>
      <div className="mt-6 flex justify-center text-body-small">
        <Button variant="invisible" size="small" onClick={() => onRestart(false)}>
          {t('auth.mfa.back')}
        </Button>
      </div>
    </AuthCard>
  )
}

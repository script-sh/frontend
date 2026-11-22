'use client'

import { useMutation } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { postRequestVerification } from '../api/request-verification'

export function ResendVerification(): ReactNode {
  const t = useTranslations()
  const resend = useMutation({ mutationFn: postRequestVerification })

  if (resend.isSuccess) {
    return <span className="text-body-small text-fg-success">{t('auth.verify.resendSent')}</span>
  }

  const error =
    resend.error === null
      ? null
      : ApiError.is(resend.error)
        ? resend.error
        : normalizeThrown(resend.error)

  return (
    <span className="flex flex-col items-start gap-2">
      <Button size="small" loading={resend.isPending} onClick={() => resend.mutate()}>
        {t('auth.verify.resend')}
      </Button>
      {error === null ? null : (
        <span className="text-body-small text-fg-danger">
          {translateKey(t, errorCopyKey(error, 'generic'))}
        </span>
      )}
    </span>
  )
}

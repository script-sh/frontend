'use client'

import { useMutation } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey, errorFlashValues } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import type { OAuthProvider } from '../api/oauth'
import { leaveForProvider } from '../model/oauth-return'
import { useOAuthProviders } from '../model/use-oauth-providers'
import { PROVIDER_NAME, ProviderIcon } from './provider-icon'

export function OAuthButtons({ next }: { next: Href | null }): ReactNode {
  const t = useTranslations()
  const locale = useLocale()
  const providers = useOAuthProviders()
  const leave = useMutation({
    mutationFn: (provider: OAuthProvider) => leaveForProvider(provider, 'sign_in', next),
  })

  const enabled = providers.data ?? []
  if (enabled.length === 0) return null

  const error =
    leave.error === null
      ? null
      : ApiError.is(leave.error)
        ? leave.error
        : normalizeThrown(leave.error)

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {enabled.map((provider) => (
          <Button
            key={provider}
            size="large"
            fullWidth
            leadingIcon={<ProviderIcon provider={provider} />}
            loading={leave.isPending && leave.variables === provider}
            disabled={leave.isPending || leave.isSuccess}
            onClick={() => leave.mutate(provider)}
          >
            {t('auth.oauth.continueWith', { provider: PROVIDER_NAME[provider] })}
          </Button>
        ))}
      </div>
      {error === null ? null : (
        <Flash tone="danger">
          {translateKey(t, errorCopyKey(error, 'oauth'), errorFlashValues(error, locale))}
        </Flash>
      )}
      <div className="flex items-center gap-3 text-body-small text-fg-muted">
        <span className="h-px flex-1 bg-border-default" />
        {t('auth.oauth.or')}
        <span className="h-px flex-1 bg-border-default" />
      </div>
    </div>
  )
}

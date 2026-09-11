'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

export function OAuthPlaceholder(): ReactNode {
  const t = useTranslations()

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--borderColor-default)]" />
        <span className="text-body-small text-fg-muted">{t('auth.oauthDivider')}</span>
        <span className="h-px flex-1 bg-[var(--borderColor-default)]" />
      </div>
      <div className="mt-4 flex flex-col items-center justify-center gap-1 rounded-large border border-border-default px-4 py-5 text-center">
        <span className="text-body-medium text-fg-muted">{t('auth.oauthProviders')}</span>
        <span className="text-body-small text-fg-subtle">{t('auth.oauthComingSoon')}</span>
      </div>
    </div>
  )
}

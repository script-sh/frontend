'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { AccessTokensSection } from './access-tokens-section'
import { MfaSection } from './mfa-section'

export function AccountSettings(): ReactNode {
  const t = useTranslations('account')

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      <MfaSection />
      <AccessTokensSection />
    </div>
  )
}

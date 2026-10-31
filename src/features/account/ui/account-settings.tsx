'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useSession } from '@/features/session'
import { AccessTokensSection } from './access-tokens-section'
import { MfaSection } from './mfa-section'
import { SignInMethodsSection } from './sign-in-methods-section'
import { UsernameSection } from './username-section'

export function AccountSettings(): ReactNode {
  const t = useTranslations('account')
  const { user } = useSession()

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      {user !== null && !user.username_claimed ? <UsernameSection user={user} /> : null}
      {user === null ? null : <SignInMethodsSection user={user} />}
      <MfaSection />
      <AccessTokensSection />
    </div>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useSession } from '@/features/session'
import { SectionGroup, SectionLayout } from '@/shared/ui/section-nav'
import { AccessTokensSection } from './access-tokens-section'
import { MfaSection } from './mfa-section'
import { SignInMethodsSection } from './sign-in-methods-section'
import { UsernameSection } from './username-section'

export function AccountSettings(): ReactNode {
  const t = useTranslations('account')
  const { user } = useSession()
  const choosesUsername = user !== null && !user.username_claimed
  const sections = [
    ...(choosesUsername ? [{ id: 'profile', title: t('groups.profile') }] : []),
    { id: 'sign-in', title: t('groups.signIn') },
    { id: 'tokens', title: t('groups.tokens') },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-8 px-4 py-8 md:px-10 md:py-10">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      <SectionLayout label={t('groups.label')} sections={sections}>
        {choosesUsername ? (
          <SectionGroup id="profile" title={t('groups.profile')}>
            <UsernameSection user={user} />
          </SectionGroup>
        ) : null}
        <SectionGroup id="sign-in" title={t('groups.signIn')}>
          {user === null ? null : <SignInMethodsSection user={user} />}
          <MfaSection />
        </SectionGroup>
        <SectionGroup id="tokens" title={t('groups.tokens')}>
          <AccessTokensSection />
        </SectionGroup>
      </SectionLayout>
    </div>
  )
}

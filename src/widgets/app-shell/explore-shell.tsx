'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { Button } from '@/shared/ui/button'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { AppShell, Wordmark } from './app-shell'

function Content({ children }: { children: ReactNode }): ReactNode {
  return (
    <div className="mx-auto w-full max-w-[var(--container-lg)] px-4 py-8 md:px-10 md:py-12">
      {children}
    </div>
  )
}

function PublicShell({ children }: { children: ReactNode }): ReactNode {
  const t = useTranslations('common')
  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80"
        style={{ backgroundImage: 'var(--brand-glow)' }}
      />
      <header className="sticky top-0 z-30 flex h-[var(--header-height)] items-center gap-3 border-border-muted border-b bg-default/80 px-4 backdrop-blur-xl md:px-10">
        <Wordmark />
        <nav className="ml-auto flex items-center gap-2">
          <Link href={routes.login()} variant="plain" tabIndex={-1}>
            <Button variant="invisible">{t('signIn')}</Button>
          </Link>
          <Link href={routes.signup()} variant="plain" tabIndex={-1}>
            <Button variant="primary">{t('signUp')}</Button>
          </Link>
        </nav>
      </header>
      <main id="content" className="relative">
        <Content>{children}</Content>
      </main>
    </div>
  )
}

export function ExploreShell({
  children,
  floating,
}: {
  children: ReactNode
  floating?: ReactNode
}): ReactNode {
  const session = useSession()
  if (session.status === 'authenticated') {
    return (
      <AppShell floating={floating}>
        <Content>{children}</Content>
      </AppShell>
    )
  }
  if (session.status === 'anonymous') return <PublicShell>{children}</PublicShell>
  return (
    <Content>
      <Skeleton height={320} radius="medium" />
    </Content>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { IconPlus } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Logo } from '@/shared/ui/logo'
import { AccountMenu } from './account-menu'

export function AppTopbar(): ReactNode {
  const t = useTranslations('common')
  const pathname = usePathname()

  return (
    <header className="border-border-muted border-b">
      <div className="mx-auto flex h-[var(--header-height)] max-w-[var(--container-md)] items-center gap-4 px-4">
        <Link href={routes.home()} variant="plain" aria-label={t('appName')}>
          <Logo size={28} alt="" />
        </Link>
        <Link
          href={routes.home()}
          variant="plain"
          aria-current={pathname === '/' ? 'page' : undefined}
          className={cn(
            'rounded-medium px-2 py-1 text-body-medium no-underline hover:bg-hover',
            pathname === '/' ? 'text-weight-semibold text-fg-default' : 'text-fg-muted',
          )}
        >
          {t('playbooks')}
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <Link href={routes.newPlaybook()} variant="plain">
            <Button variant="primary" size="small" leadingIcon={<IconPlus />}>
              {t('newPlaybook')}
            </Button>
          </Link>
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}

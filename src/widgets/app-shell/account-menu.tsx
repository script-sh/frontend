'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { LocaleRadioGroup, ThemeRadioGroup } from '@/features/preferences'
import { signOut, useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { Avatar } from '@/shared/ui/avatar'
import { IconChevronsUpDown, IconGear, IconSignOut } from '@/shared/ui/icon'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'

export function AccountMenu({ variant }: { variant: 'card' | 'avatar' }): ReactNode {
  const t = useTranslations('common')
  const preferences = useTranslations('preferences')
  const account = useTranslations('account')
  const router = useRouter()
  const session = useSession()
  const user = session.status === 'authenticated' ? session.user : null
  const seed = user?.username ?? user?.email ?? ''

  return (
    <Menu>
      <MenuTrigger
        aria-label={t('accountMenu')}
        className={cn(
          'flex items-center outline-none transition-colors duration-[var(--duration-fast)]',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outlineColor)]',
          variant === 'card'
            ? 'w-full gap-3 rounded-large border border-transparent p-2 text-left hover:border-border-default hover:bg-hover data-[state=open]:bg-hover'
            : 'rounded-full',
        )}
      >
        <Avatar seed={seed} size={32} />
        {variant === 'card' ? (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-medium text-fg-default text-weight-medium">
                {user?.username ?? '…'}
              </span>
              <span className="truncate text-body-small text-fg-subtle">{user?.email ?? ''}</span>
            </span>
            <span className="text-fg-subtle">
              <IconChevronsUpDown />
            </span>
          </>
        ) : null}
      </MenuTrigger>
      <MenuContent
        align={variant === 'card' ? 'start' : 'end'}
        side={variant === 'card' ? 'top' : 'bottom'}
      >
        {user?.username ? (
          <>
            <MenuLabel>{t('signedInAs', { username: user.username })}</MenuLabel>
            <MenuSeparator />
          </>
        ) : null}
        <MenuLabel>{preferences('theme.label')}</MenuLabel>
        <ThemeRadioGroup as="menu" />
        <MenuLabel>{preferences('language.label')}</MenuLabel>
        <LocaleRadioGroup as="menu" />
        <MenuSeparator />
        <MenuItem onSelect={() => router.push(routes.settings())}>
          <IconGear />
          {account('nav')}
        </MenuItem>
        <MenuItem onSelect={() => void signOut()}>
          <IconSignOut />
          {t('signOut')}
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

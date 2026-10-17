'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { LocaleRadioGroup, ThemeRadioGroup } from '@/features/preferences'
import { signOut, useSession } from '@/features/session'
import { Avatar } from '@/shared/ui/avatar'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'

const TRIGGER_CLASS =
  'flex items-center rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outlineColor)]'

export function AccountMenu(): ReactNode {
  const t = useTranslations('common')
  const preferences = useTranslations('preferences')
  const session = useSession()
  const user = session.status === 'authenticated' ? session.user : null
  const seed = user?.username ?? user?.email ?? ''

  return (
    <Menu>
      <MenuTrigger className={TRIGGER_CLASS} aria-label={t('accountMenu')}>
        <Avatar seed={seed} size={20} />
      </MenuTrigger>
      <MenuContent align="end">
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
        <MenuItem onSelect={() => void signOut()}>{t('signOut')}</MenuItem>
      </MenuContent>
    </Menu>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { UnderlineNav, UnderlineNavItem } from '@/shared/ui/underline-nav'

export type PlaybookTab = 'steps' | 'script' | 'versions' | 'machines' | 'settings'

export type PlaybookTabsProps = {
  playbookId: string
  selected: PlaybookTab
  showSettings: boolean
}

export function PlaybookTabs({ playbookId, selected, showSettings }: PlaybookTabsProps): ReactNode {
  const t = useTranslations('playbooks.nav')

  return (
    <UnderlineNav aria-label={t('label')}>
      <UnderlineNavItem href={routes.playbook(playbookId)} selected={selected === 'steps'}>
        {t('steps')}
      </UnderlineNavItem>
      <UnderlineNavItem href={routes.playbookScript(playbookId)} selected={selected === 'script'}>
        {t('script')}
      </UnderlineNavItem>
      <UnderlineNavItem
        href={routes.playbookVersions(playbookId)}
        selected={selected === 'versions'}
      >
        {t('versions')}
      </UnderlineNavItem>
      <UnderlineNavItem
        href={routes.playbookMachines(playbookId)}
        selected={selected === 'machines'}
      >
        {t('machines')}
      </UnderlineNavItem>
      {showSettings ? (
        <UnderlineNavItem
          href={routes.playbookSettings(playbookId)}
          selected={selected === 'settings'}
        >
          {t('settings')}
        </UnderlineNavItem>
      ) : null}
    </UnderlineNav>
  )
}

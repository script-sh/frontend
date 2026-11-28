'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { UnderlineNav, UnderlineNavItem } from '@/shared/ui/underline-nav'

export type PlaybookTab = 'steps' | 'run' | 'versions' | 'activity' | 'settings'

export type PlaybookTabsProps = {
  playbookId: string
  selected: PlaybookTab
  showSettings: boolean
}

export function PlaybookTabs({ playbookId, selected, showSettings }: PlaybookTabsProps): ReactNode {
  const t = useTranslations('playbooks.nav')
  const delivery = useTranslations('playbooks.delivery')
  const tabs: Array<{ tab: PlaybookTab; href: ReturnType<typeof routes.playbook> }> = [
    { tab: 'steps', href: routes.playbook(playbookId) },
    { tab: 'run', href: routes.playbookRun(playbookId) },
    { tab: 'versions', href: routes.playbookVersions(playbookId) },
    { tab: 'activity', href: routes.playbookActivity(playbookId) },
    ...(showSettings
      ? [{ tab: 'settings' as const, href: routes.playbookSettings(playbookId) }]
      : []),
  ]

  return (
    <UnderlineNav aria-label={t('label')}>
      {tabs.map(({ tab, href }) => (
        <UnderlineNavItem key={tab} href={href} selected={selected === tab}>
          {tab === 'run' ? delivery('tab') : tab === 'steps' ? t('overview') : t(tab)}
        </UnderlineNavItem>
      ))}
    </UnderlineNav>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { UnderlineNav, UnderlineNavItem } from '@/shared/ui/underline-nav'

export type PlaybookTab =
  | 'overview'
  | 'steps'
  | 'script'
  | 'run'
  | 'activity'
  | 'versions'
  | 'settings'

export type PlaybookTabsProps = {
  playbookId: string
  selected: PlaybookTab
  showSettings: boolean
}

export function PlaybookTabs({ playbookId, selected, showSettings }: PlaybookTabsProps): ReactNode {
  const t = useTranslations('playbooks.nav')
  const delivery = useTranslations('playbooks.delivery')
  const tabs: Array<{ tab: PlaybookTab; href: ReturnType<typeof routes.playbook> }> = [
    { tab: 'overview', href: routes.playbook(playbookId) },
    { tab: 'steps', href: routes.playbookSteps(playbookId) },
    { tab: 'script', href: routes.playbookScript(playbookId) },
    { tab: 'run', href: routes.playbookRun(playbookId) },
    { tab: 'activity', href: routes.playbookActivity(playbookId) },
    { tab: 'versions', href: routes.playbookVersions(playbookId) },
    ...(showSettings
      ? [{ tab: 'settings' as const, href: routes.playbookSettings(playbookId) }]
      : []),
  ]

  return (
    <UnderlineNav aria-label={t('label')}>
      {tabs.map(({ tab, href }) => (
        <UnderlineNavItem key={tab} href={href} selected={selected === tab}>
          {tab === 'run' ? delivery('tab') : t(tab)}
        </UnderlineNavItem>
      ))}
    </UnderlineNav>
  )
}

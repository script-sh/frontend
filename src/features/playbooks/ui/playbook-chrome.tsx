'use client'

import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { playbookQueryOptions } from '../model/queries'
import { PlaybookBreadcrumb } from './playbook-breadcrumb'
import { type PlaybookTab, PlaybookTabs } from './playbook-tabs'

export type PlaybookChromeProps = { playbookId: string; children: ReactNode }

type ChromeRoute = {
  tab: PlaybookTab | null
  width: 'md' | 'lg'
  titleIsCurrent: boolean
}

function routeFor(pathname: string, playbookId: string): ChromeRoute {
  const versions = routes.playbookVersions(playbookId)

  if (pathname === routes.playbook(playbookId)) {
    return { tab: 'steps', width: 'lg', titleIsCurrent: true }
  }
  if (pathname === routes.playbookEdit(playbookId)) {
    return { tab: null, width: 'md', titleIsCurrent: false }
  }
  if (pathname === routes.playbookSettings(playbookId)) {
    return { tab: 'settings', width: 'lg', titleIsCurrent: false }
  }
  if (pathname === versions || pathname.startsWith(`${versions}/`)) {
    return { tab: 'versions', width: 'lg', titleIsCurrent: false }
  }
  return { tab: null, width: 'md', titleIsCurrent: false }
}

const WIDTH_CLASS: Record<ChromeRoute['width'], string> = {
  md: 'mx-auto flex max-w-[var(--container-md)] flex-col gap-4 px-4 py-8',
  lg: 'mx-auto flex max-w-[var(--container-lg)] flex-col gap-4 px-4 py-8',
}

export function PlaybookChrome({ playbookId, children }: PlaybookChromeProps): ReactNode {
  const pathname = usePathname()
  const route = routeFor(pathname, playbookId)
  const { data } = useQuery(playbookQueryOptions(playbookId))

  const breadcrumbSlot =
    data === undefined ? null : (
      <PlaybookBreadcrumb
        playbookId={playbookId}
        title={data.title}
        isCurrent={route.titleIsCurrent}
      />
    )

  const tabsSlot =
    data === undefined || route.tab === null ? null : (
      <PlaybookTabs playbookId={playbookId} selected={route.tab} />
    )

  return (
    <div className={WIDTH_CLASS[route.width]}>
      {breadcrumbSlot}
      {tabsSlot}
      {children}
    </div>
  )
}

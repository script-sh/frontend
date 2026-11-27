'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { CopyId } from '@/shared/ui/copy-block'
import { IconLock, IconPencil } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { playbookQueryOptions } from '../model/queries'
import { OsMark } from './os-mark'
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

  if (pathname === routes.playbookEdit(playbookId)) {
    return { tab: null, width: 'md', titleIsCurrent: false }
  }
  if (pathname === routes.playbookCompare(playbookId)) {
    return { tab: 'versions', width: 'lg', titleIsCurrent: false }
  }
  const tabs: Array<[string, PlaybookTab]> = [
    [routes.playbook(playbookId), 'overview'],
    [routes.playbookSteps(playbookId), 'steps'],
    [routes.playbookScript(playbookId), 'script'],
    [routes.playbookRun(playbookId), 'run'],
    [routes.playbookActivity(playbookId), 'activity'],
    [routes.playbookMachines(playbookId), 'activity'],
    [routes.playbookSettings(playbookId), 'settings'],
  ]
  const matched = tabs.find(([path]) => path === pathname)
  if (matched !== undefined) {
    return { tab: matched[1], width: 'lg', titleIsCurrent: matched[1] === 'overview' }
  }
  if (pathname === versions || pathname.startsWith(`${versions}/`)) {
    return { tab: 'versions', width: 'lg', titleIsCurrent: false }
  }
  return { tab: null, width: 'md', titleIsCurrent: false }
}

const WIDTH_CLASS: Record<ChromeRoute['width'], string> = {
  md: 'mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-6 px-4 py-8 md:px-6 md:py-10',
  lg: 'mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-10',
}

export function PlaybookChrome({ playbookId, children }: PlaybookChromeProps): ReactNode {
  const pathname = usePathname()
  const route = routeFor(pathname, playbookId)
  const { data } = useQuery(playbookQueryOptions(playbookId))
  const t = useTranslations('playbooks')
  const copy = useTranslations('common.copy')
  const role = useWorkspaceRole(data?.workspace_id)

  const headerSlot =
    data === undefined ? null : (
      <header className="flex flex-col gap-4">
        <PlaybookBreadcrumb
          playbookId={playbookId}
          title={data.title}
          isCurrent={route.titleIsCurrent}
        />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 min-w-0 truncate text-title-page">{data.title}</h1>
          <OsMark targets={data.current_version.targets} />
          {data.visibility === 'private' ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border-default bg-neutral-muted px-2 py-px text-body-small text-fg-muted text-weight-medium">
              <IconLock />
              {t('settings.access.private')}
            </span>
          ) : null}
          {route.tab !== null && allows(role, 'edit') ? (
            <Link href={routes.playbookEdit(playbookId)} variant="plain" className="ml-auto">
              <span className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control border border-border-default bg-[var(--button-default-bgColor-rest)] px-3 text-body-small text-fg-default text-weight-medium shadow-[var(--shadow-resting-small)] transition-colors duration-[var(--duration-fast)] hover:border-border-neutral-emphasis hover:bg-[var(--button-default-bgColor-hover)]">
                <IconPencil />
                {t('nav.edit')}
              </span>
            </Link>
          ) : null}
        </div>
        {route.tab === 'overview' ? <CopyId value={playbookId} label={copy('playbookId')} /> : null}
        {route.tab === null ? null : (
          <PlaybookTabs
            playbookId={playbookId}
            selected={route.tab}
            showSettings={allows(role, 'edit')}
          />
        )}
      </header>
    )

  return (
    <div className={WIDTH_CLASS[route.width]}>
      {headerSlot}
      {children}
    </div>
  )
}

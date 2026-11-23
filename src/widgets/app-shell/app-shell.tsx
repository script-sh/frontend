'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ChatList } from '@/features/assistant'
import { PendingRequestsBadge } from '@/features/change-requests'
import { GettingStarted, TOUR_ATTRIBUTE, type TourStep } from '@/features/onboarding'
import { PlaybookNavList } from '@/features/playbooks'
import { useSession } from '@/features/session'
import { useCurrentWorkspace, WorkspaceSwitcher } from '@/features/workspaces'
import { type Href, routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from '@/shared/ui/brand-mark'
import { Button } from '@/shared/ui/button'
import {
  IconGear,
  IconGlobe,
  IconInbox,
  IconLayers,
  IconPlus,
  IconServer,
  IconSparkle,
} from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { AccountMenu } from './account-menu'
import { FirstServerOffer } from './first-server-offer'
import { useChecklistFacts } from './use-checklist-facts'

export function Wordmark(): ReactNode {
  const t = useTranslations('common')
  return (
    <Link
      href={routes.home()}
      variant="plain"
      className="flex items-center gap-2.5 rounded-medium"
      aria-label={t('appName')}
    >
      <BrandMark size={28} />
      <span className="font-mono text-body-large text-fg-default text-weight-semibold tracking-tight">
        {t('appName')}
      </span>
    </Link>
  )
}

function NewPlaybookButton({ compact }: { compact: boolean }): ReactNode {
  const t = useTranslations('common')
  return (
    <Link
      href={routes.newPlaybook()}
      variant="plain"
      tabIndex={-1}
      className={compact ? '' : 'block'}
    >
      <Button
        variant="primary"
        size={compact ? 'small' : 'medium'}
        fullWidth={!compact}
        leadingIcon={<IconPlus />}
        aria-label={compact ? t('newPlaybook') : undefined}
      >
        {compact ? null : t('newPlaybook')}
      </Button>
    </Link>
  )
}

function NavItem({
  href,
  active,
  icon,
  tour,
  children,
}: {
  href: Href
  active: boolean
  icon: ReactNode
  tour: TourStep
  children: ReactNode
}): ReactNode {
  return (
    <Link
      href={href}
      variant="plain"
      aria-current={active ? 'page' : undefined}
      {...{ [TOUR_ATTRIBUTE]: tour }}
      className={cn(
        'flex items-center gap-2.5 rounded-medium px-2.5 py-2 text-body-medium text-weight-medium transition-colors duration-[var(--duration-fast)]',
        active
          ? 'bg-selected text-fg-default'
          : 'text-fg-muted hover:bg-hover hover:text-fg-default',
      )}
    >
      {icon}
      {children}
    </Link>
  )
}

function activeChat(pathname: string): string | null {
  const prefix = '/assistant/'
  return pathname.startsWith(prefix) ? pathname.slice(prefix.length).split('/')[0] || null : null
}

function Sidebar(): ReactNode {
  const t = useTranslations('common')
  const pathname = usePathname()
  const { current, scope } = useCurrentWorkspace()
  const session = useSession()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  const facts = useChecklistFacts(current, scope)
  const onPlaybooks = pathname === routes.playbooks()
  const onAssistant = pathname === routes.home() || pathname.startsWith('/assistant/')
  const onSettings = pathname === routes.settings()
  const account = useTranslations('account')

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-border-muted border-r bg-default/70 px-4 py-5 backdrop-blur-xl md:flex">
      <div className="px-1">
        <Wordmark />
      </div>
      <WorkspaceSwitcher />
      <NewPlaybookButton compact={false} />
      <nav aria-label={t('primaryNav')} className="flex flex-col gap-0.5">
        <NavItem href={routes.home()} active={onAssistant} icon={<IconSparkle />} tour="assistant">
          {t('assistant')}
        </NavItem>
        <NavItem
          href={routes.playbooks()}
          active={onPlaybooks}
          icon={<IconLayers />}
          tour="playbooks"
        >
          {t('playbooks')}
        </NavItem>
        <NavItem
          href={routes.explore()}
          active={pathname.startsWith(routes.explore())}
          icon={<IconGlobe />}
          tour="explore"
        >
          {t('explore')}
        </NavItem>
        <NavItem
          href={routes.fleet()}
          active={pathname.startsWith(routes.fleet())}
          icon={<IconServer />}
          tour="fleet"
        >
          {t('fleet')}
        </NavItem>
        {current === undefined ? null : (
          <NavItem
            href={routes.requests()}
            active={pathname.startsWith(routes.requests())}
            icon={<IconInbox />}
            tour="requests"
          >
            {t('requests')}
            <PendingRequestsBadge workspaceId={current.id} />
          </NavItem>
        )}
        <NavItem href={routes.settings()} active={onSettings} icon={<IconGear />} tour="settings">
          {account('nav')}
        </NavItem>
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {onAssistant ? (
          <ChatList workspaceId={current?.id ?? null} activeId={activeChat(pathname)} />
        ) : (
          <PlaybookNavList />
        )}
      </div>
      <GettingStarted
        userId={userId}
        facts={facts}
        ready={current !== undefined && pathname !== routes.connect()}
      />
      <FirstServerOffer userId={userId} machines={facts.machines} />
      <AccountMenu variant="card" />
    </aside>
  )
}

function MobileBar(): ReactNode {
  return (
    <header className="sticky top-0 z-30 flex h-[var(--header-height)] items-center gap-3 border-border-muted border-b bg-default/80 px-4 backdrop-blur-xl md:hidden">
      <Wordmark />
      <div className="ml-auto flex items-center gap-3">
        <NewPlaybookButton compact />
        <AccountMenu variant="avatar" />
      </div>
    </header>
  )
}

export function AppShell({
  children,
  floating,
}: {
  children: ReactNode
  floating?: ReactNode
}): ReactNode {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
      <Sidebar />
      <div className="relative flex min-w-0 flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80"
          style={{ backgroundImage: 'var(--brand-glow)' }}
        />
        <MobileBar />
        <main id="content" className="relative flex-1">
          {children}
        </main>
      </div>
      {floating}
    </div>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { AlertBell } from '@/features/alerts'
import { ChatList } from '@/features/assistant'
import { PendingRequestsBadge } from '@/features/change-requests'
import { GettingStarted, TOUR_ATTRIBUTE, type TourStep } from '@/features/onboarding'
import { PlaybookNavList } from '@/features/playbooks'
import { useSession } from '@/features/session'
import { useCurrentWorkspace, WorkspaceSwitcher } from '@/features/workspaces'
import { type Href, invitePathPrefix, routes } from '@/shared/config/routes'
import { usePathname } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { BrandMark } from '@/shared/ui/brand-mark'
import { Button } from '@/shared/ui/button'
import {
  IconChevronsLeft,
  IconChevronsRight,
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
import { type SidebarState, useSidebar } from './use-sidebar'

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
    <Link href={routes.newPlaybook()} variant="plain" tabIndex={-1}>
      <Button
        variant="primary"
        size="small"
        leadingIcon={<IconPlus />}
        aria-label={compact ? t('newPlaybook') : undefined}
      >
        {compact ? null : t('newPlaybook')}
      </Button>
    </Link>
  )
}

function NewPlaybookItem(): ReactNode {
  const t = useTranslations('common')
  return (
    <Link
      href={routes.newPlaybook()}
      variant="plain"
      className="flex items-center gap-2.5 rounded-medium px-2.5 py-2 text-body-medium text-fg-muted text-weight-medium transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
    >
      <IconPlus />
      {t('newPlaybook')}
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

const TOUR_SUPPRESSED_PREFIXES = [routes.connect(), routes.welcome(), invitePathPrefix]

function tourSuppressed(pathname: string): boolean {
  return TOUR_SUPPRESSED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function activeChat(pathname: string): string | null {
  const prefix = '/assistant/'
  return pathname.startsWith(prefix) ? pathname.slice(prefix.length).split('/')[0] || null : null
}

function SidebarToggle({
  label,
  icon,
  onClick,
  className,
}: {
  label: string
  icon: ReactNode
  onClick: () => void
  className?: string
}): ReactNode {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-medium text-fg-muted outline-none',
        'transition-[background-color,color,opacity] duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outlineColor)]',
        className,
      )}
    >
      {icon}
    </button>
  )
}

type SidebarMode = 'docked' | 'peek' | 'hidden'

function sidebarMode(sidebar: SidebarState): SidebarMode {
  if (sidebar.docked) return 'docked'
  return sidebar.peeking ? 'peek' : 'hidden'
}

function Sidebar({ sidebar }: { sidebar: SidebarState }): ReactNode {
  const mode = sidebarMode(sidebar)
  const t = useTranslations('common')
  const pathname = usePathname()
  const { current, scope } = useCurrentWorkspace()
  const session = useSession()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  const facts = useChecklistFacts(current, scope)
  const onPlaybooks = pathname === routes.playbooks()
  const onAssistant = pathname === routes.home() || pathname.startsWith('/assistant/')
  const onNamespace = current !== undefined && pathname.startsWith(routes.workspace(current.id))

  return (
    <aside
      aria-label={t('sidebar')}
      inert={mode === 'hidden'}
      onPointerEnter={mode === 'docked' ? undefined : sidebar.startPeek}
      onPointerLeave={mode === 'docked' ? undefined : sidebar.endPeek}
      className={cn(
        'app-sidebar group/sidebar fixed left-0 z-40 hidden w-[var(--sidebar-width)] flex-col gap-5 border-border-muted bg-default px-3 py-3 md:flex',
        mode === 'docked' && 'top-0 bottom-0 rounded-none border-r',
        mode === 'peek' &&
          'top-14 bottom-3 rounded-r-large border border-l-0 border-border-default shadow-[var(--shadow-floating-small)]',
        mode === 'hidden' &&
          'top-14 bottom-3 -translate-x-full rounded-r-large border border-l-0 opacity-0',
      )}
    >
      <div className="flex items-center gap-1">
        <WorkspaceSwitcher className="flex-1" />
        <AlertBell workspaceId={current?.id ?? null} />
        {mode === 'docked' ? (
          <SidebarToggle
            label={t('hideSidebar')}
            icon={<IconChevronsLeft />}
            onClick={sidebar.hide}
            className="opacity-0 focus-visible:opacity-100 group-hover/sidebar:opacity-100"
          />
        ) : (
          <SidebarToggle
            label={t('showSidebar')}
            icon={<IconChevronsRight />}
            onClick={sidebar.show}
          />
        )}
      </div>
      <nav aria-label={t('primaryNav')} className="flex flex-col gap-0.5">
        <NewPlaybookItem />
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
        <div className="my-2 h-px bg-border-muted" />
        <NavItem
          href={routes.explore()}
          active={pathname.startsWith(routes.explore())}
          icon={<IconGlobe />}
          tour="explore"
        >
          {t('explore')}
        </NavItem>
        {current === undefined ? null : (
          <NavItem
            href={routes.workspace(current.id)}
            active={onNamespace}
            icon={<IconGear />}
            tour="settings"
          >
            {t('namespaceSettings')}
          </NavItem>
        )}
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
        ready={current !== undefined && !tourSuppressed(pathname)}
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

function SidebarReveal({ sidebar }: { sidebar: SidebarState }): ReactNode {
  const t = useTranslations('common')
  if (sidebar.docked) return null
  return (
    <>
      <div
        aria-hidden="true"
        onPointerEnter={sidebar.startPeek}
        onPointerLeave={sidebar.endPeek}
        className="fixed inset-y-0 left-0 z-30 hidden w-3 md:block"
      />
      <div
        onPointerEnter={sidebar.startPeek}
        onPointerLeave={sidebar.endPeek}
        className="pop-in fixed top-3 left-3 z-30 hidden md:block"
      >
        <SidebarToggle
          label={t('showSidebar')}
          icon={<IconChevronsRight />}
          onClick={sidebar.show}
        />
      </div>
    </>
  )
}

export function AppShell({
  children,
  floating,
}: {
  children: ReactNode
  floating?: ReactNode
}): ReactNode {
  const sidebar = useSidebar()
  return (
    <div
      data-sidebar-motion={sidebar.animated ? '' : undefined}
      className={cn(
        'app-frame min-h-dvh md:grid',
        sidebar.docked
          ? 'md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]'
          : 'md:grid-cols-[0px_minmax(0,1fr)]',
      )}
    >
      <div aria-hidden="true" className="hidden md:block" />
      <Sidebar sidebar={sidebar} />
      <SidebarReveal sidebar={sidebar} />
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

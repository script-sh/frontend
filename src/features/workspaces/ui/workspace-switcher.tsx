'use client'

import { useTranslations } from 'next-intl'
import { Fragment, type ReactNode, useMemo, useState } from 'react'
import { consoleEnabled } from '@/shared/config/console'
import { routes } from '@/shared/config/routes'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { IconChevronsUpDown, IconExternal, IconGear, IconPlus } from '@/shared/ui/icon'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'
import type { Workspace } from '../api/workspaces'
import { managesOrganization } from '../model/console-handoff'
import { workspaceErrorKey } from '../model/error-message'
import { groupWorkspaces } from '../model/groups'
import { sectionAfterSwitch } from '../model/section'
import { useOpenConsole } from '../model/use-open-console'
import { useCurrentWorkspace, useOrganizations, useSwitchWorkspace } from '../model/use-workspaces'
import { CreateTeamDialog } from './create-team-dialog'
import { TeamMark } from './namespace-mark'

export function WorkspaceSwitcher({ className }: { className?: string }): ReactNode {
  const t = useTranslations('workspaces')
  const root = useTranslations()
  const router = useRouter()
  const pathname = usePathname()
  const { workspaces, current } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const handoff = useOpenConsole()
  const [creating, setCreating] = useState(false)
  const organizations = useOrganizations()
  const groups = useMemo(
    () => groupWorkspaces(workspaces ?? [], organizations ?? []),
    [workspaces, organizations],
  )
  const consoleOrganizations = consoleEnabled
    ? groups.organizations.filter((group) => managesOrganization(group.role))
    : []

  const label = (workspace: Pick<Workspace, 'kind' | 'name'>): string =>
    workspace.kind === 'personal' ? t('personal') : workspace.name

  const item = (workspace: Workspace): ReactNode => (
    <MenuRadioItem key={workspace.id} value={workspace.id}>
      <TeamMark
        seed={workspace.id}
        label={label(workspace)}
        organization={workspace.organization}
        size="small"
      />
      <span className="min-w-0 flex-1 truncate">{label(workspace)}</span>
      <span className="text-body-small text-fg-subtle">{t(`roles.${workspace.role}`)}</span>
    </MenuRadioItem>
  )

  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label={t('switcher')}
          className={cn(
            'flex min-w-0 items-center gap-2.5 rounded-medium px-1.5 py-1.5 text-left outline-none',
            'transition-colors duration-[var(--duration-fast)] hover:bg-hover data-[state=open]:bg-hover',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outlineColor)]',
            className,
          )}
        >
          {current === undefined ? (
            <span className="size-7 shrink-0 rounded-medium bg-muted" />
          ) : (
            <TeamMark
              seed={current.id}
              label={label(current)}
              organization={current.organization}
              size="medium"
            />
          )}
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-body-medium text-fg-default text-weight-semibold">
              {current === undefined ? '…' : label(current)}
            </span>
            <span className="truncate text-body-small text-fg-subtle">
              {current === undefined ? '' : t(`roles.${current.role}`)}
            </span>
          </span>
          <span className="text-fg-subtle">
            <IconChevronsUpDown />
          </span>
        </MenuTrigger>
        <MenuContent align="start" side="bottom" className="w-64">
          <MenuRadioGroup
            value={current?.id ?? ''}
            onValueChange={(id) => {
              switchWorkspace(id)
              const next = sectionAfterSwitch(pathname, id)
              if (next !== null) router.push(next)
            }}
          >
            {groups.personal.length === 0 ? null : (
              <>
                <MenuLabel>{t('groups.personal')}</MenuLabel>
                {groups.personal.map(item)}
              </>
            )}
            {groups.teams.length === 0 ? null : (
              <>
                <MenuLabel>{t('groups.teams')}</MenuLabel>
                {groups.teams.map(item)}
              </>
            )}
            {groups.organizations.map((group) => (
              <Fragment key={group.id}>
                <MenuLabel className="truncate">{group.name}</MenuLabel>
                {group.teams.length === 0 ? (
                  <span className="block px-2 py-1.5 text-body-small text-fg-subtle">
                    {t('groups.noTeams')}
                  </span>
                ) : (
                  group.teams.map(item)
                )}
              </Fragment>
            ))}
          </MenuRadioGroup>
          <MenuSeparator />
          {consoleOrganizations.map((group) => (
            <MenuItem
              key={group.id}
              disabled={handoff.pending}
              onSelect={(event) => {
                event.preventDefault()
                handoff.open({ organizationId: group.id, next: null })
              }}
            >
              <IconExternal />
              <span className="min-w-0 flex-1 truncate">{t('console', { name: group.name })}</span>
            </MenuItem>
          ))}
          {handoff.error === null ? null : (
            <MenuLabel role="alert" className="text-fg-danger">
              {translateKey(root, workspaceErrorKey(handoff.error))}
            </MenuLabel>
          )}
          {current === undefined ? null : (
            <MenuItem onSelect={() => router.push(routes.workspace(current.id))}>
              <IconGear />
              {t('settingsLink')}
            </MenuItem>
          )}
          <MenuItem onSelect={() => setCreating(true)}>
            <IconPlus />
            {t('create.open')}
          </MenuItem>
        </MenuContent>
      </Menu>
      <CreateTeamDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

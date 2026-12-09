'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { identiconCells } from '@/shared/lib/identicon'
import { IconChevronsUpDown, IconGear, IconPlus } from '@/shared/ui/icon'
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
import { sectionAfterSwitch } from '../model/section'
import { useCurrentWorkspace, useSwitchWorkspace } from '../model/use-workspaces'
import { CreateOrganizationDialog } from './create-organization-dialog'

const MARK_COLOR_VAR: readonly string[] = [
  'var(--avatar-1)',
  'var(--avatar-2)',
  'var(--avatar-3)',
  'var(--avatar-4)',
  'var(--avatar-5)',
  'var(--avatar-6)',
  'var(--avatar-7)',
  'var(--avatar-8)',
]

function NamespaceMark({
  seed,
  label,
  size,
}: {
  seed: string
  label: string
  size: 'small' | 'medium'
}): ReactNode {
  const { colorIndex } = identiconCells(seed)
  const initial = Array.from(label.trim())[0]?.toUpperCase() ?? '·'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-medium text-fg-onEmphasis text-weight-semibold',
        size === 'medium' ? 'size-7 text-body-medium' : 'size-5 text-body-small',
      )}
      style={{ backgroundColor: MARK_COLOR_VAR[colorIndex] ?? MARK_COLOR_VAR[0] }}
    >
      {initial}
    </span>
  )
}

export function WorkspaceSwitcher({ className }: { className?: string }): ReactNode {
  const t = useTranslations('workspaces')
  const router = useRouter()
  const pathname = usePathname()
  const { workspaces, current } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const [creating, setCreating] = useState(false)

  const label = (workspace: Pick<Workspace, 'kind' | 'name'>): string =>
    workspace.kind === 'personal' ? t('personal') : workspace.name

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
            <NamespaceMark seed={current.id} label={label(current)} size="medium" />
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
          <MenuLabel>{t('switcherLabel')}</MenuLabel>
          <MenuRadioGroup
            value={current?.id ?? ''}
            onValueChange={(id) => {
              switchWorkspace(id)
              const next = sectionAfterSwitch(pathname, id)
              if (next !== null) router.push(next)
            }}
          >
            {(workspaces ?? []).map((workspace) => (
              <MenuRadioItem key={workspace.id} value={workspace.id}>
                <NamespaceMark seed={workspace.id} label={label(workspace)} size="small" />
                <span className="min-w-0 flex-1 truncate">{label(workspace)}</span>
                <span className="text-body-small text-fg-subtle">
                  {t(`roles.${workspace.role}`)}
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
          <MenuSeparator />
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
      <CreateOrganizationDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

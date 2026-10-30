'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'
import { IconChevronsUpDown, IconGear, IconGroup, IconPerson, IconPlus } from '@/shared/ui/icon'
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
import { useCurrentWorkspace } from '../model/use-workspaces'
import { CreateOrganizationDialog } from './create-organization-dialog'

export function WorkspaceSwitcher(): ReactNode {
  const t = useTranslations('workspaces')
  const router = useRouter()
  const queryClient = useQueryClient()
  const { workspaces, current, select } = useCurrentWorkspace()
  const [creating, setCreating] = useState(false)

  const label = (kind: string, name: string): string => (kind === 'personal' ? t('personal') : name)

  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label={t('switcher')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-medium border border-border-default px-2.5 py-2 text-left outline-none',
            'transition-colors duration-[var(--duration-fast)] hover:bg-hover data-[state=open]:bg-hover',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-outlineColor)]',
          )}
        >
          <span className="text-fg-muted">
            {current?.kind === 'organization' ? <IconGroup /> : <IconPerson />}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body-medium text-fg-default text-weight-medium">
              {current === undefined ? '…' : label(current.kind, current.name)}
            </span>
            <span className="truncate text-body-small text-fg-subtle">
              {current === undefined ? '' : t(`roles.${current.role}`)}
            </span>
          </span>
          <span className="text-fg-subtle">
            <IconChevronsUpDown />
          </span>
        </MenuTrigger>
        <MenuContent align="start" side="bottom">
          <MenuLabel>{t('switcherLabel')}</MenuLabel>
          <MenuRadioGroup
            value={current?.id ?? ''}
            onValueChange={(id) => {
              select(id)
              void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
              router.push(routes.home())
            }}
          >
            {(workspaces ?? []).map((workspace) => (
              <MenuRadioItem key={workspace.id} value={workspace.id}>
                <span className="truncate">{label(workspace.kind, workspace.name)}</span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
          <MenuSeparator />
          {current?.kind === 'organization' ? (
            <MenuItem onSelect={() => router.push(routes.workspace(current.id))}>
              <IconGear />
              {t('settingsLink')}
            </MenuItem>
          ) : null}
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

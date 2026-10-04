'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { IconArrowDown, IconArrowUp, IconCopy, IconKebab, IconTrash } from '@/shared/ui/icon'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/shared/ui/menu'

export type StepActionsProps = {
  position: number
  total: number
  onDuplicate(): void
  onRemove(): void
  onMoveUp(): void
  onMoveDown(): void
}

export function StepActions({
  position,
  total,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: StepActionsProps): ReactNode {
  const t = useTranslations('playbooks.editor')

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="invisible" size="small" aria-label={t('stepActions')}>
          <IconKebab />
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        {position > 1 ? (
          <MenuItem onSelect={onMoveUp}>
            <IconArrowUp />
            {t('moveUp')}
          </MenuItem>
        ) : null}
        {position < total ? (
          <MenuItem onSelect={onMoveDown}>
            <IconArrowDown />
            {t('moveDown')}
          </MenuItem>
        ) : null}
        <MenuItem onSelect={onDuplicate}>
          <IconCopy />
          {t('duplicate')}
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={onRemove}>
          <IconTrash />
          {t('remove')}
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

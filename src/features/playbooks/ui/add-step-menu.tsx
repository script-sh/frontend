'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef } from 'react'
import { Button } from '@/shared/ui/button'
import { IconPlus } from '@/shared/ui/icon'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu'
import { STEP_MODULES, type StepModule } from '../model/step-draft'

export function AddStepMenu({ onAdd }: { onAdd(module: StepModule): void }): ReactNode {
  const t = useTranslations('playbooks.editor')
  const added = useRef(false)

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button leadingIcon={<IconPlus />}>{t('addStep')}</Button>
      </MenuTrigger>
      <MenuContent
        align="start"
        onCloseAutoFocus={(event) => {
          if (!added.current) return
          added.current = false
          event.preventDefault()
        }}
      >
        {STEP_MODULES.map((module) => (
          <MenuItem
            key={module}
            onSelect={() => {
              added.current = true
              onAdd(module)
            }}
          >
            {t(`addStepMenu.${module}`)}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { type ConsolePath, consoleEnabled } from '@/shared/config/console'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { IconExternal } from '@/shared/ui/icon'
import { workspaceErrorKey } from '../model/error-message'
import { useOpenConsole } from '../model/use-open-console'

export function ConsoleButton({
  organizationId,
  next = null,
  variant = 'default',
  children,
}: {
  organizationId: string | null
  next?: ConsolePath | null
  variant?: 'default' | 'primary'
  children: ReactNode
}): ReactNode {
  const root = useTranslations()
  const handoff = useOpenConsole()
  if (!consoleEnabled) return null
  return (
    <span className="flex flex-col items-end gap-1">
      <Button
        size="small"
        variant={variant}
        loading={handoff.pending}
        onClick={() => handoff.open({ organizationId, next })}
      >
        {children}
        <IconExternal size={14} />
      </Button>
      {handoff.error === null ? null : (
        <span role="alert" className="text-body-small text-fg-danger">
          {translateKey(root, workspaceErrorKey(handoff.error))}
        </span>
      )}
    </span>
  )
}

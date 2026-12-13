'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { consolePaths } from '@/shared/config/console'
import { IconBuilding } from '@/shared/ui/icon'
import { ConsoleButton } from './console-button'

export function OrganizationUpgradeCard(): ReactNode {
  const t = useTranslations('workspaces.upgrade')
  return (
    <section className="flex items-center gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)]">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-large border border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent"
      >
        <IconBuilding size={20} />
      </span>
      <span className="min-w-0 flex-1 text-body-medium text-weight-semibold">{t('title')}</span>
      <ConsoleButton organizationId={null} next={consolePaths.newOrganization}>
        {t('action')}
      </ConsoleButton>
    </section>
  )
}

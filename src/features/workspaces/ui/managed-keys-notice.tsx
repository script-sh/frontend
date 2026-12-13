'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { consoleEnabled } from '@/shared/config/console'
import type { WorkspaceOrganization } from '../api/workspaces'
import { managesOrganization } from '../model/console-handoff'
import { ConsoleButton } from './console-button'
import { NamespaceMark } from './namespace-mark'

export function ManagedKeysNotice({
  organization,
}: {
  organization: WorkspaceOrganization
}): ReactNode {
  const t = useTranslations('workspaces.managedKeys')
  return (
    <div className="flex items-center gap-3 rounded-large border border-border-default bg-default px-4 py-3">
      <NamespaceMark seed={organization.id} label={organization.name} size="medium" />
      <span className="min-w-0 flex-1 truncate text-body-medium">
        {t('provided', { name: organization.name })}
      </span>
      {consoleEnabled && managesOrganization(organization.role) ? (
        <ConsoleButton organizationId={organization.id}>{t('console')}</ConsoleButton>
      ) : null}
    </div>
  )
}

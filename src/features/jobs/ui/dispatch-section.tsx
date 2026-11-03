'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { translateKey } from '@/shared/i18n/translate-key'
import { Flash } from '@/shared/ui/flash'
import type { Dispatched } from '../api/jobs'
import { JobActions } from './job-actions'
import { JobList } from './job-list'

export type DispatchSectionProps = {
  playbookId: string
  versionId: string
  workspaceId: string
  title: string
  description: string
}

export function DispatchSection({
  playbookId,
  versionId,
  workspaceId,
  title,
  description,
}: DispatchSectionProps): ReactNode {
  const t = useTranslations('jobs')
  const root = useTranslations()
  const role = useWorkspaceRole(workspaceId)
  const [sent, setSent] = useState<Dispatched | null>(null)

  if (!allows(role, 'edit')) return null
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-title-small">{title}</h2>
          <p className="m-0 text-body-small text-fg-muted">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <JobActions versionId={versionId} workspaceId={workspaceId} onDispatched={setSent} />
        </div>
      </div>
      {sent === null ? null : (
        <>
          <Flash tone={sent.skipped.length === 0 ? 'success' : 'warning'}>
            <div className="flex flex-col gap-1">
              <span>{t('dispatch.sent', { count: sent.jobs.length })}</span>
              {sent.skipped.map((item) => (
                <span key={item.machine_id}>
                  {t('dispatch.skipped', {
                    name: item.machine_name,
                    reason: translateKey(root, `jobs.dispatch.reason.${item.reason}`),
                  })}
                </span>
              ))}
            </div>
          </Flash>
          <JobList
            source={{ playbookId, dispatchId: sent.dispatch_id }}
            workspaceId={workspaceId}
            title={t('list.justSent')}
            show="machine"
          />
        </>
      )}
    </section>
  )
}

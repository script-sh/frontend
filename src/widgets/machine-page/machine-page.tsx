'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { MachineDetail } from '@/features/fleet'
import { JobList } from '@/features/jobs'

export function MachinePage({ id }: { id: string }): ReactNode {
  const t = useTranslations('jobs.list')
  return (
    <MachineDetail
      id={id}
      jobs={(machineId, workspaceId) => (
        <JobList
          source={{ machineId }}
          workspaceId={workspaceId}
          title={t('title')}
          description={t('machineSubtitle')}
          show="version"
        />
      )}
    />
  )
}

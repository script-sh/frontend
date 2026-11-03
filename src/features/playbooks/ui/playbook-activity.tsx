'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { JobList } from '@/features/jobs'
import { playbookQueryOptions } from '../model/queries'
import { PlaybookMachines } from './playbook-machines'
import { RecentRuns } from './recent-runs'

export function PlaybookActivity({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('jobs.list')
  const playbook = useQuery(playbookQueryOptions(playbookId))
  return (
    <div className="flex flex-col gap-6">
      {playbook.data === undefined ? null : (
        <JobList
          source={{ playbookId }}
          workspaceId={playbook.data.workspace_id}
          title={t('title')}
          description={t('playbookSubtitle')}
          limit={20}
          show="machine"
        />
      )}
      <RecentRuns playbookId={playbookId} />
      <PlaybookMachines playbookId={playbookId} />
    </div>
  )
}

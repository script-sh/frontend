'use client'

import type { ReactNode } from 'react'
import { PlaybookMachines } from './playbook-machines'
import { RecentRuns } from './recent-runs'

export function PlaybookActivity({ playbookId }: { playbookId: string }): ReactNode {
  return (
    <div className="flex flex-col gap-6">
      <RecentRuns playbookId={playbookId} />
      <PlaybookMachines playbookId={playbookId} />
    </div>
  )
}

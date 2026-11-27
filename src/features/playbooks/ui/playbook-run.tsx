'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { DispatchSection } from '@/features/jobs'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbookQueryOptions } from '../model/queries'
import { ApprovalNotice } from './approval-notice'
import { LinkPolicyPanel } from './link-policy-panel'
import { PullPanel } from './pull-panel'

const COLUMN = 'flex flex-col gap-4'

export function PlaybookRun({ playbookId }: { playbookId: string }): ReactNode {
  const query = useQuery(playbookQueryOptions(playbookId))
  const t = useTranslations('jobs.section')

  if (query.data === undefined) {
    return (
      <div className={COLUMN}>
        <Skeleton height={220} radius="medium" />
        <Skeleton height={120} radius="medium" />
      </div>
    )
  }

  const playbook = query.data
  const version = playbook.current_version
  return (
    <div className={COLUMN}>
      <ApprovalNotice versionId={version.id} />
      {version.revoked_at === null && version.pullable ? (
        <div data-spotlight="dispatch">
          <DispatchSection
            playbookId={playbookId}
            versionId={version.id}
            workspaceId={playbook.workspace_id}
            title={t('title')}
            description={t('description')}
          />
        </div>
      ) : null}
      <div data-spotlight="run_command">
        <PullPanel
          playbookId={playbookId}
          versionId={version.id}
          playbookShortId={playbook.short_id}
          versionShortId={version.short_id}
          offerLatest
          pullable={version.pullable}
          revokedAt={version.revoked_at}
          visibility={playbook.visibility}
          latestLinkEnabled={playbook.latest_link_enabled}
          targets={version.targets}
          requiredVariables={version.required_variables}
          modules={version.steps.map((step) => step.payload.module)}
        />
      </div>
      <div data-spotlight="link">
        <LinkPolicyPanel versionId={version.id} workspaceId={playbook.workspace_id} />
      </div>
    </div>
  )
}

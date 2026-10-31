'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconCopy, IconDownload, IconFork, IconPencil } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { exportFileName, exportPlaybook } from '../model/playbook-export'
import { playbookQueryOptions } from '../model/queries'
import { saveJson } from '../model/save-json'
import { readStoredDrafts, type StoredDrafts } from '../model/stored-drafts'
import { useExplanation } from '../model/use-explanation'
import { AnalysisPanel } from './analysis-panel'
import { ApprovalNotice } from './approval-notice'
import { DraftPendingBanner } from './draft-pending-banner'
import { ExplainPanel } from './explain-panel'
import { ForkPanel } from './fork-panel'
import { ForkedFrom } from './forked-from'
import { LinkPolicyPanel } from './link-policy-panel'
import { PlaybookAbout } from './playbook-about'
import { PullPanel } from './pull-panel'
import { ReadOnlyStep } from './read-only-step'
import { RecentRuns } from './recent-runs'

const GRID = 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_var(--rail-width)]'

export function PlaybookViewSkeleton(): ReactNode {
  return (
    <div className={GRID}>
      <div className="flex flex-col gap-3">
        <Skeleton height={32} radius="medium" />
        <Skeleton height={44} radius="medium" />
        <Skeleton height={44} radius="medium" />
        <Skeleton height={44} radius="medium" />
      </div>
    </div>
  )
}

export function PlaybookView({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks')
  const share = useTranslations('playbooks.share')
  const root = useTranslations()
  const query = useQuery(playbookQueryOptions(playbookId))
  const [drafts, setDrafts] = useState<StoredDrafts | null>(null)
  const [forking, setForking] = useState(false)

  const currentVersionNumber = query.data?.current_version.version_number ?? null
  const explanation = useExplanation(query.data?.current_version.id ?? '')
  const editable = allows(useWorkspaceRole(query.data?.workspace_id), 'edit')

  useEffect(() => {
    if (currentVersionNumber === null) return
    setDrafts(readStoredDrafts(playbookId, currentVersionNumber))
  }, [playbookId, currentVersionNumber])

  if (query.data === undefined) {
    const loadError = query.error
    if (loadError === null) return <PlaybookViewSkeleton />
    if (loadError.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              loadError.status === 403 ? 'playbooks.errors.notYours' : 'errors.unknown',
            )}
          </span>
          <div className="flex gap-2">
            {loadError.status === 403 ? null : (
              <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
            )}
            <Link href={routes.home()}>{root('errors.goHome')}</Link>
          </div>
        </div>
      </Flash>
    )
  }

  const playbook = query.data
  const version = playbook.current_version

  return (
    <div className={GRID}>
      <div className="flex flex-col gap-4">
        {drafts === null || drafts.cell === 'L1' ? null : (
          <DraftPendingBanner
            playbookId={playbookId}
            drafts={drafts}
            currentVersionNumber={version.version_number}
          />
        )}
        <PullPanel
          playbookId={playbookId}
          versionId={version.id}
          pullable={version.pullable}
          revokedAt={version.revoked_at}
          visibility={playbook.visibility}
          latestLinkEnabled={playbook.latest_link_enabled}
          osTarget={version.os_target}
          requiredVariables={version.required_variables}
        />
        <ApprovalNotice versionId={version.id} />
        <LinkPolicyPanel versionId={version.id} workspaceId={playbook.workspace_id} />
        <AnalysisPanel versionId={version.id} />
        <RecentRuns playbookId={playbookId} />
        <header className="mt-2 flex items-center gap-3">
          <h2 className="m-0 text-title-small">
            {t('list.steps', { count: version.steps.length })}
            <span className="ml-2 text-body-medium text-fg-subtle text-weight-medium">
              {t('versions.version', { number: version.version_number })}
            </span>
          </h2>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              size="small"
              leadingIcon={<IconDownload />}
              onClick={() => saveJson(exportFileName(playbook.title), exportPlaybook(playbook))}
            >
              {share('export')}
            </Button>
            <Button size="small" leadingIcon={<IconFork />} onClick={() => setForking(true)}>
              {t('fork.open')}
            </Button>
            <Link href={routes.newPlaybook({ from: playbookId })} variant="plain" tabIndex={-1}>
              <Button size="small" leadingIcon={<IconCopy />}>
                {share('duplicate')}
              </Button>
            </Link>
            {editable ? (
              <Link href={routes.playbookEdit(playbookId)} variant="plain">
                <span className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control border border-border-default bg-[var(--button-default-bgColor-rest)] px-3 text-body-small text-fg-default text-weight-medium shadow-[var(--shadow-resting-small)] transition-colors duration-[var(--duration-fast)] hover:border-border-neutral-emphasis hover:bg-[var(--button-default-bgColor-hover)]">
                  <IconPencil />
                  {t('nav.edit')}
                </span>
              </Link>
            ) : null}
          </div>
        </header>
        {forking ? (
          <ForkPanel
            source={{ versionId: version.id, title: playbook.title }}
            onCancel={() => setForking(false)}
          />
        ) : null}
        {playbook.forked_from_version_id ? (
          <ForkedFrom versionId={playbook.forked_from_version_id} />
        ) : null}
        <ExplainPanel explanation={explanation} />
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {version.steps.map((step) => (
            <ReadOnlyStep
              key={step.hash_id + String(step.index)}
              step={step}
              disclosure="collapsible"
              explanation={explanation.stepText.get(step.index)}
            />
          ))}
        </ol>
      </div>
      <PlaybookAbout playbook={playbook} />
    </div>
  )
}

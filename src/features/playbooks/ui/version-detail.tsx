'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { DispatchSection } from '@/features/jobs'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatAbsolute } from '@/shared/lib/format/date'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { CopyId } from '@/shared/ui/copy-block'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbookQueryOptions } from '../model/queries'
import { useExplanation } from '../model/use-explanation'
import { useVersion } from '../model/use-version'
import { AnalysisPanel } from './analysis-panel'
import { ApprovalNotice } from './approval-notice'
import { ExplainPanel } from './explain-panel'
import { LinkPolicyPanel } from './link-policy-panel'
import { PullPanel } from './pull-panel'
import { ReadOnlyStep } from './read-only-step'
import { RestoreVersion } from './restore-version'
import { ScriptViewer } from './script-viewer'
import { useTargetsLabel } from './use-targets-label'

function contextLines(value: unknown): string[] {
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).map(([name, entry]) => `${name}=${String(entry)}`)
  }
  return [String(value)]
}

export function VersionDetailSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton height={32} radius="medium" />
      <Skeleton height={160} radius="medium" />
    </div>
  )
}

export type VersionDetailProps = { playbookId: string; versionId: string }

export function VersionDetail({ playbookId, versionId }: VersionDetailProps): ReactNode {
  const t = useTranslations('playbooks.versions')
  const root = useTranslations()
  const copy = useTranslations('common.copy')
  const labelTargets = useTargetsLabel()
  const locale = useLocale()
  const detail = useVersion(versionId)
  const playbook = useQuery(playbookQueryOptions(playbookId))
  const delivery = useTranslations('playbooks.delivery')
  const [scriptOpen, setScriptOpen] = useState(false)
  const [runOpen, setRunOpen] = useState(false)
  const explanation = useExplanation(versionId, playbook.data?.workspace_id)
  const editable = allows(useWorkspaceRole(playbook.data?.workspace_id), 'edit')
  const jobsT = useTranslations('jobs.section')

  if (detail.error !== null) {
    if (detail.error.status === 404) notFound()
    return (
      <div className="py-8">
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>
              {translateKey(
                root,
                detail.error.status === 403
                  ? 'playbooks.errors.notYours'
                  : errorCopyKey(detail.error, 'generic'),
              )}
            </span>
            <div className="flex gap-2">
              {detail.error.status === 403 ? null : (
                <Button onClick={detail.retry}>{root('errors.tryAgain')}</Button>
              )}
              <Link href={routes.home()}>{root('errors.goHome')}</Link>
            </div>
          </div>
        </Flash>
      </div>
    )
  }

  const version = detail.version
  if (detail.pending || version === undefined) return <VersionDetailSkeleton />
  if (playbook.data !== undefined && version.playbook_id !== playbook.data.id) notFound()

  const context = Object.entries(version.context)
  const canRestore =
    editable &&
    version.revoked_at === null &&
    playbook.data !== undefined &&
    playbook.data.current_version.id !== version.id

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-title-medium">{t('version', { number: version.version_number })}</h1>
          <div className="flex flex-wrap gap-2">
            {canRestore && playbook.data !== undefined ? (
              <RestoreVersion
                playbookId={playbookId}
                versionId={version.id}
                versionNumber={version.version_number}
                nextNumber={playbook.data.current_version.version_number + 1}
              />
            ) : null}
            <Button loading={detail.busy} onClick={detail.useAsBase}>
              {t('useAsBase')}
            </Button>
          </div>
        </div>
        <p className="text-body-small text-fg-muted">
          {t('steps', { count: version.steps.length })}
          {' · '}
          {labelTargets(version.targets)}
          {' · '}
          {t('created', { time: formatAbsolute(version.created_at, locale) })}
          {' · '}
          {delivery('pulls.count', { count: version.pulls.count })}
        </p>
        <CopyId value={version.id} label={copy('versionId')} />
      </div>

      {version.restored_from_version_id === null ? null : (
        <p className="m-0 text-body-small text-fg-muted">
          <Link href={routes.playbookVersion(playbookId, version.restored_from_version_id)}>
            {t('restoredFrom')}
          </Link>
        </p>
      )}

      {version.revoked_at === null ? null : (
        <Flash tone="warning">
          {t('revoked', { date: formatAbsolute(version.revoked_at, locale) })}
        </Flash>
      )}

      <ApprovalNotice versionId={version.id} />

      {version.revoked_at === null && version.pullable && playbook.data !== undefined ? (
        <DispatchSection
          playbookId={playbookId}
          versionId={version.id}
          workspaceId={playbook.data.workspace_id}
          title={jobsT('title')}
          description={jobsT('description')}
        />
      ) : null}

      <ExplainPanel explanation={explanation} />

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {version.steps.map((step) => (
          <ReadOnlyStep
            key={step.hash_id + String(step.index)}
            step={step}
            disclosure="expanded"
            explanation={explanation.stepText.get(step.index)}
          />
        ))}
      </ol>

      {context.length === 0 ? null : (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-title-small">{t('context')}</h2>
          <dl className="m-0 grid gap-3 rounded-large border border-border-default bg-default px-5 py-4 shadow-[var(--shadow-resting-small)]">
            {context.map(([key, value]) => (
              <div key={key} className="grid gap-1 sm:grid-cols-[120px_1fr] sm:gap-4">
                <dt className="text-body-medium text-fg-muted">{key}</dt>
                <dd className="m-0 flex flex-col gap-1 font-mono text-body-medium">
                  {contextLines(value).map((line) => (
                    <span key={line} className="break-all">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <AnalysisPanel versionId={versionId} />

      {version.revoked_at === null ? (
        <section className="flex flex-col gap-3">
          <div>
            <Button aria-expanded={runOpen} onClick={() => setRunOpen((open) => !open)}>
              {delivery(runOpen ? 'runVersion.hide' : 'runVersion.show')}
            </Button>
          </div>
          {runOpen ? (
            <>
              <PullPanel
                playbookId={playbookId}
                versionId={version.id}
                versionShortId={version.short_id}
                offerLatest={false}
                pullable={version.pullable}
                revokedAt={version.revoked_at}
                visibility={playbook.data?.visibility ?? 'private'}
                latestLinkEnabled={false}
                targets={version.targets}
                requiredVariables={version.required_variables}
                modules={version.steps.map((step) => step.payload.module)}
              />

              <LinkPolicyPanel versionId={version.id} workspaceId={playbook.data?.workspace_id} />
            </>
          ) : null}
        </section>
      ) : null}

      {version.pullable ? (
        <section className="flex flex-col gap-3">
          <div>
            <Button aria-expanded={scriptOpen} onClick={() => setScriptOpen((open) => !open)}>
              {delivery(scriptOpen ? 'script.hide' : 'script.show')}
            </Button>
          </div>
          {scriptOpen ? (
            <ScriptViewer
              versionId={version.id}
              title={playbook.data?.title ?? ''}
              versionNumber={version.version_number}
            />
          ) : null}
        </section>
      ) : null}

      <ConfirmDialog
        open={detail.replacing !== null}
        onOpenChange={(open) => {
          if (!open) detail.cancelUseAsBase()
        }}
        title={t('useAsBase')}
        description={t('useAsBaseConfirm', { number: version.version_number })}
        confirmLabel={t('useAsBase')}
        cancelLabel={root('common.cancel')}
        tone="default"
        onConfirm={detail.confirmUseAsBase}
      />
    </div>
  )
}

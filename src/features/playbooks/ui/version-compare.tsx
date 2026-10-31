'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowRight, IconChevronLeft } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { versionQueryOptions } from '../model/queries'
import { diffVersions } from '../model/version-diff'
import { ReadOnlyStep } from './read-only-step'
import { useTargetsLabel } from './use-targets-label'

export function VersionCompareSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton height={32} radius="medium" />
      <Skeleton height={56} radius="medium" />
      <Skeleton height={56} radius="medium" />
    </div>
  )
}

export type VersionCompareProps = {
  playbookId: string
  baseId: string | null
  headId: string | null
}

export function VersionCompare({ playbookId, baseId, headId }: VersionCompareProps): ReactNode {
  const t = useTranslations('playbooks.versions.compare')
  const labelTargets = useTargetsLabel()
  const root = useTranslations()
  const base = useQuery({ ...versionQueryOptions(baseId ?? ''), enabled: baseId !== null })
  const head = useQuery({ ...versionQueryOptions(headId ?? ''), enabled: headId !== null })

  const back = (
    <Link
      href={routes.playbookVersions(playbookId)}
      className="inline-flex items-center gap-1 text-body-medium"
    >
      <IconChevronLeft />
      {t('backToVersions')}
    </Link>
  )

  if (baseId === null || headId === null) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="m-0 text-body-medium text-fg-muted">{t('missing')}</p>
        {back}
      </div>
    )
  }

  const failed = base.error ?? head.error
  if (failed !== null) {
    if (failed.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              failed.status === 403 ? 'playbooks.errors.notYours' : errorCopyKey(failed, 'generic'),
            )}
          </span>
          {failed.status === 403 ? null : (
            <Button
              onClick={() => {
                void base.refetch()
                void head.refetch()
              }}
            >
              {root('errors.tryAgain')}
            </Button>
          )}
        </div>
      </Flash>
    )
  }

  if (base.data === undefined || head.data === undefined) return <VersionCompareSkeleton />
  if (base.data.playbook_id !== playbookId || head.data.playbook_id !== playbookId) notFound()

  const diff = diffVersions(base.data, head.data)
  const changed = diff.added > 0 || diff.removed > 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        {back}
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 inline-flex items-center gap-2 font-mono text-title-medium">
            <Link href={routes.playbookVersion(playbookId, base.data.id)} variant="plain">
              v{base.data.version_number}
            </Link>
            <span className="text-fg-subtle">
              <IconArrowRight />
            </span>
            <Link href={routes.playbookVersion(playbookId, head.data.id)} variant="plain">
              v{head.data.version_number}
            </Link>
          </h2>
          {diff.added > 0 ? (
            <Badge tone="success">{t('added', { count: diff.added })}</Badge>
          ) : null}
          {diff.removed > 0 ? (
            <Badge tone="attention">{t('removed', { count: diff.removed })}</Badge>
          ) : null}
        </div>
      </div>

      {diff.targets === null ? null : (
        <Flash tone="info">
          {t('osChanged', {
            before: labelTargets(diff.targets.before),
            after: labelTargets(diff.targets.after),
          })}
        </Flash>
      )}

      {diff.context.length === 0 ? null : (
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-title-small">{t('context')}</h3>
          <dl className="m-0 flex flex-col gap-2 rounded-large border border-border-default bg-default px-5 py-4 font-mono text-body-small">
            {diff.context.map((entry) => (
              <div key={entry.key} className="grid gap-1 sm:grid-cols-[120px_1fr]">
                <dt className="text-fg-muted">{entry.key}</dt>
                <dd className="m-0 flex flex-col gap-0.5 break-all">
                  {entry.before === null ? null : (
                    <span className="text-fg-danger">− {entry.before}</span>
                  )}
                  {entry.after === null ? null : (
                    <span className="text-fg-success">+ {entry.after}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {changed ? null : <p className="m-0 text-body-medium text-fg-muted">{t('identicalSteps')}</p>}

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {diff.steps.map((change) => (
          <ReadOnlyStep
            key={`${change.kind}:${'baseIndex' in change ? change.baseIndex : ''}:${'headIndex' in change ? change.headIndex : ''}`}
            step={change.step}
            disclosure="collapsible"
            change={change.kind === 'kept' ? undefined : change.kind}
          />
        ))}
      </ol>
    </div>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Flash } from '@/shared/ui/flash'
import type { VersionDiff } from '../model/version-diff'
import { ReadOnlyStep } from './read-only-step'
import { useTargetsLabel } from './use-targets-label'

export function VersionChanges({
  diff,
  open = false,
}: {
  diff: VersionDiff
  open?: boolean
}): ReactNode {
  const t = useTranslations('playbooks.versions.compare')
  const labelTargets = useTargetsLabel()
  const changed = diff.added > 0 || diff.removed > 0 || diff.changed > 0

  return (
    <>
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
            disclosure={open ? 'expanded' : 'collapsible'}
            change={change.kind === 'kept' ? undefined : change.kind}
            fields={change.kind === 'changed' ? change.fields : undefined}
          />
        ))}
      </ol>
    </>
  )
}

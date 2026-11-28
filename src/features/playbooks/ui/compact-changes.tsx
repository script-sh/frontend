'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { describeStep } from '../model/describe-step'
import type { VersionDiff } from '../model/version-diff'

const MARK = { added: '+', removed: '−', changed: '~' } as const

const TONE = {
  added: 'text-fg-success',
  removed: 'text-fg-danger',
  changed: 'text-fg-attention',
} as const

export function StepCounts({
  diff,
}: {
  diff: Pick<VersionDiff, 'added' | 'removed'> & { changed?: number }
}): ReactNode {
  const t = useTranslations('playbooks.versions.compare')
  return (
    <p className="m-0 flex flex-wrap gap-x-3 text-body-medium">
      {diff.changed === undefined || diff.changed === 0 ? null : (
        <span className="text-fg-attention">{t('changed', { count: diff.changed })}</span>
      )}
      <span className="text-fg-success">{t('added', { count: diff.added })}</span>
      <span className="text-fg-danger">{t('removed', { count: diff.removed })}</span>
    </p>
  )
}

export function CompactChanges({
  diff,
  limit,
}: {
  diff: VersionDiff
  limit?: number | undefined
}): ReactNode {
  const t = useTranslations('playbooks.versions.compare')
  const changed = diff.steps.filter((change) => change.kind !== 'kept')
  const shown = limit === undefined ? changed : changed.slice(0, limit)
  return (
    <section className="flex flex-col gap-2">
      <StepCounts diff={diff} />
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {shown.map((change) => (
          <li
            key={`${change.kind}:${'baseIndex' in change ? change.baseIndex : ''}:${'headIndex' in change ? change.headIndex : ''}`}
            className={cn('flex items-baseline gap-2 font-mono text-body-small', TONE[change.kind])}
          >
            <span aria-hidden="true">{MARK[change.kind]}</span>
            <span className="min-w-0 truncate text-fg-default">
              {change.step.payload.module} · {describeStep(change.step)}
            </span>
          </li>
        ))}
      </ul>
      {changed.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('noStepChanges')}</p>
      ) : null}
      {changed.length > shown.length ? (
        <p className="m-0 text-body-small text-fg-muted">
          {t('moreChanges', { count: changed.length - shown.length })}
        </p>
      ) : null}
    </section>
  )
}

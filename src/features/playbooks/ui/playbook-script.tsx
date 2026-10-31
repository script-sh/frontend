'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import type { CompileTargetValue } from '../api/types'
import { playbookQueryOptions } from '../model/queries'
import { ScriptViewer } from './script-viewer'
import { TargetViewer } from './target-viewer'

const TARGETS: readonly CompileTargetValue[] = ['bash', 'dockerfile', 'cloud-init', 'ansible']

export function PlaybookScriptSkeleton(): ReactNode {
  return <Skeleton height={320} radius="medium" />
}

export function PlaybookScript({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.delivery.script')
  const root = useTranslations()
  const targets = useTranslations('playbooks.delivery.script.targets')
  const query = useQuery(playbookQueryOptions(playbookId))
  const [target, setTarget] = useState<CompileTargetValue>('bash')
  const groupName = useId()

  if (query.data === undefined) {
    if (query.error === null) return <PlaybookScriptSkeleton />
    if (query.error.status === 404) notFound()
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {translateKey(
              root,
              query.error.status === 403
                ? 'playbooks.errors.notYours'
                : errorCopyKey(query.error, 'generic'),
            )}
          </span>
          {query.error.status === 403 ? null : (
            <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
          )}
        </div>
      </Flash>
    )
  }

  const version = query.data.current_version

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-title-small">{t('title')}</h2>
          <p className="m-0 text-body-medium text-fg-muted">
            {target === 'bash'
              ? t('intro', { number: version.version_number })
              : targets('derived', { number: version.version_number })}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label={targets('label')}
          className="inline-flex w-fit rounded-medium border border-border-default bg-muted p-0.5"
        >
          {TARGETS.map((option) => (
            <label
              key={option}
              className={cn(
                'cursor-pointer rounded-small px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
                'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
                target === option
                  ? 'bg-default text-fg-default shadow-[var(--shadow-resting-small)]'
                  : 'text-fg-muted hover:text-fg-default',
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={option}
                checked={target === option}
                onChange={() => setTarget(option)}
                className="sr-only"
              />
              {targets(`${option}.name`)}
            </label>
          ))}
        </div>
      </div>
      <p className="m-0 text-body-small text-fg-muted">{targets(`${target}.hint`)}</p>
      {target === 'bash' ? (
        <ScriptViewer
          versionId={version.id}
          title={query.data.title}
          versionNumber={version.version_number}
        />
      ) : (
        <TargetViewer versionId={version.id} target={target} />
      )}
    </div>
  )
}

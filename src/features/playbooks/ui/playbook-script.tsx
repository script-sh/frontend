'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { notFound } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import { playbookQueryOptions } from '../model/queries'
import { ScriptViewer } from './script-viewer'

export function PlaybookScriptSkeleton(): ReactNode {
  return <Skeleton height={320} radius="medium" />
}

export function PlaybookScript({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.delivery.script')
  const root = useTranslations()
  const query = useQuery(playbookQueryOptions(playbookId))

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
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('title')}</h2>
        <p className="m-0 text-body-medium text-fg-muted">
          {t('intro', { number: version.version_number })}
        </p>
      </div>
      <ScriptViewer
        versionId={version.id}
        title={query.data.title}
        versionNumber={version.version_number}
      />
    </div>
  )
}

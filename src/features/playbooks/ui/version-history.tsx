'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Panel } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { useVersionHistory } from '../model/use-version-history'
import { Pagination } from './pagination'
import { VersionRow } from './version-row'

const SKELETON_ROWS = [1, 2, 3, 4, 5]

export function VersionHistorySkeleton(): ReactNode {
  return (
    <div className="mx-auto flex max-w-[var(--container-md)] flex-col gap-2 px-4 py-8">
      {SKELETON_ROWS.map((row) => (
        <Skeleton key={row} height={56} radius="medium" />
      ))}
    </div>
  )
}

export function VersionHistory({ playbookId }: { playbookId: string }): ReactNode {
  const t = useTranslations('playbooks.versions')
  const root = useTranslations()
  const history = useVersionHistory(playbookId)

  return (
    <div className="mx-auto flex max-w-[var(--container-md)] flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <Link href={routes.playbook(playbookId)} variant="muted">
          {t('backToEditor')}
        </Link>
        <h1 className="text-title-medium">{t('history')}</h1>
      </div>

      {history.error !== null ? (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{translateKey(root, errorCopyKey(history.error, 'generic'))}</span>
            <Button onClick={history.retry}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      ) : null}

      {history.error === null && (history.pending || history.versions === undefined) ? (
        <VersionHistorySkeleton />
      ) : null}

      {history.error === null && history.versions !== undefined ? (
        <>
          <Panel
            aria-busy={history.stale || undefined}
            className="overflow-hidden border border-border-default"
          >
            {history.versions.items.map((version) => (
              <VersionRow
                key={version.id}
                version={version}
                current={version.id === history.playbook?.current_version.id}
              />
            ))}
          </Panel>
          <Pagination
            page={history.page}
            totalPages={history.totalPages}
            hrefFor={(page) => routes.playbookVersions(playbookId, { page })}
          />
        </>
      ) : null}
    </div>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Panel } from '@/shared/ui/panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { pruneExpiredDrafts } from '../model/draft-storage'
import { type PlaybookListView, usePlaybookList } from '../model/use-playbook-list'
import { ListEmptyState } from './list-empty-state'
import { Pagination } from './pagination'
import { PlaybookRow } from './playbook-row'

const SKELETON_CARDS = [1, 2, 3]

let prunedThisDocument = false

export function PlaybookListSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-3">
      {SKELETON_CARDS.map((row) => (
        <Skeleton key={row} height={64} radius="medium" />
      ))}
    </div>
  )
}

function ListError({ list }: { list: PlaybookListView }): ReactNode {
  const root = useTranslations()
  if (list.error === null) return null

  return (
    <Flash tone="danger">
      <div className="flex flex-col items-start gap-3">
        <span>{translateKey(root, errorCopyKey(list.error, 'generic'))}</span>
        <Button onClick={list.retry}>{root('errors.tryAgain')}</Button>
      </div>
    </Flash>
  )
}

function BeyondLastPage(): ReactNode {
  const t = useTranslations('playbooks.list')

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-body-medium text-fg-muted">{t('beyondLastPage')}</p>
      <Link href={routes.home()}>{t('firstPage')}</Link>
    </div>
  )
}

function ListBody({ list }: { list: PlaybookListView }): ReactNode {
  if (list.error !== null) return <ListError list={list} />
  if (list.pending || list.data === undefined) return <PlaybookListSkeleton />
  if (list.data.total === 0) return <ListEmptyState />
  if (list.beyondLastPage) return <BeyondLastPage />

  return (
    <>
      <Panel
        aria-busy={list.stale || undefined}
        className="overflow-hidden border border-border-default"
      >
        {list.data.items.map((playbook) => (
          <PlaybookRow key={playbook.id} playbook={playbook} />
        ))}
      </Panel>
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        hrefFor={(page) => routes.home({ page })}
      />
    </>
  )
}

export function PlaybookList(): ReactNode {
  const t = useTranslations('playbooks.list')
  const list = usePlaybookList()

  useEffect(() => {
    if (prunedThisDocument) return
    prunedThisDocument = true
    pruneExpiredDrafts()
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline gap-3">
        <h1 className="text-title-medium">{t('title')}</h1>
        {list.data ? (
          <span className="text-body-small text-fg-muted">
            {t('count', { count: list.data.total })}
          </span>
        ) : null}
      </div>
      <ListBody list={list} />
    </div>
  )
}

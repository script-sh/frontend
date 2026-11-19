'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconPlus } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { pruneExpiredDrafts } from '../model/draft-storage'
import { isFiltered } from '../model/list-filter'
import { type PlaybookListView, usePlaybookList } from '../model/use-playbook-list'
import { AccountOverview } from './account-overview'
import { ListEmptyState } from './list-empty-state'
import { Pagination } from './pagination'
import { PlaybookCard } from './playbook-card'
import { PlaybookFilters } from './playbook-filters'

const SKELETON_CARDS = [1, 2, 3]

let prunedThisDocument = false

export function PlaybookListSkeleton(): ReactNode {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {SKELETON_CARDS.map((row) => (
        <Skeleton key={row} height={168} radius="medium" />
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
      <Link href={routes.playbooks()}>{t('firstPage')}</Link>
    </div>
  )
}

function NoMatches(): ReactNode {
  const t = useTranslations('playbooks.list.search')

  return (
    <div className="flex flex-col items-start gap-2 rounded-large border border-border-default border-dashed px-6 py-10">
      <p className="m-0 text-title-small">{t('noMatches')}</p>
      <p className="m-0 text-body-medium text-fg-muted">{t('noMatchesHint')}</p>
      <Link href={routes.playbooks()}>{t('clear')}</Link>
    </div>
  )
}

function ListBody({ list }: { list: PlaybookListView }): ReactNode {
  if (list.error !== null) return <ListError list={list} />
  if (list.pending || list.data === undefined) return <PlaybookListSkeleton />
  if (list.data.total === 0) return isFiltered(list.filter) ? <NoMatches /> : <ListEmptyState />
  if (list.beyondLastPage) return <BeyondLastPage />

  return (
    <>
      <ul
        aria-busy={list.stale || undefined}
        className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3"
      >
        {list.data.items.map((playbook) => (
          <li key={playbook.id} className="flex">
            <PlaybookCard playbook={playbook} />
          </li>
        ))}
      </ul>
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        hrefFor={(page) => routes.playbooks({ page, ...list.filter })}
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
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 text-title-page">{t('title')}</h1>
          <p className="m-0 text-body-medium text-fg-muted">
            {list.data ? `${t('count', { count: list.data.total })} · ` : ''}
            {t('subtitle')}
          </p>
        </div>
        <Link href={routes.newPlaybook()} variant="plain" tabIndex={-1} className="hidden md:block">
          <Button variant="default" leadingIcon={<IconPlus />}>
            {t('empty.cta')}
          </Button>
        </Link>
      </header>
      <AccountOverview />
      {list.data?.total === 0 && !isFiltered(list.filter) ? null : (
        <PlaybookFilters filter={list.filter} />
      )}
      <ListBody list={list} />
    </div>
  )
}

'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { SEARCH_KINDS, type SearchGroup } from '../api/inventory'
import { parseSearchFilter, type SearchFilter, versionCounts } from '../model/search-filter'
import { useFleetSearch } from '../model/use-inventory'

const DEBOUNCE_MS = 300

function useDebounced(value: string, apply: (next: string) => void): void {
  useEffect(() => {
    const timer = setTimeout(() => apply(value), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [value, apply])
}

function Group({ group }: { group: SearchGroup }): ReactNode {
  const t = useTranslations('inventory.search')
  const counts = versionCounts(group)
  const biggest = Math.max(...counts.map((count) => count.machines))
  return (
    <li className="flex flex-col gap-3 rounded-medium border border-border-default p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-body-medium text-weight-semibold">{group.name}</span>
        <span className="text-body-small text-fg-muted">{t(`kinds.${group.kind}`)}</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {counts.map((count) => (
          <li key={count.version} className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
            <code className="truncate text-body-small">
              {count.version === '' ? '-' : count.version}
            </code>
            <span
              aria-hidden="true"
              className="h-2 rounded-full bg-[var(--chart-cat-1)]"
              style={{ width: `${Math.max(4, (count.machines / biggest) * 100)}%` }}
            />
            <span className="text-body-small text-fg-muted tabular-nums">
              {t('machines', { count: count.machines })}
            </span>
          </li>
        ))}
      </ul>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {group.hits.map((hit) => (
          <li key={`${hit.machine_id}:${hit.version}:${hit.location}`}>
            <Link href={routes.fleetMachine(hit.machine_id, { tab: 'inventory' })}>
              {hit.machine_name}
            </Link>
            <span className="text-body-small text-fg-muted">
              {' '}
              {hit.version === '' ? '' : hit.version}
              {hit.location === '' ? '' : ` · ${hit.location}`}
            </span>
          </li>
        ))}
      </ul>
    </li>
  )
}

function Results({ filter }: { filter: SearchFilter }): ReactNode {
  const t = useTranslations('inventory.search')
  const root = useTranslations()
  const router = useRouter()
  const workspace = useCurrentWorkspace().current
  const search = useFleetSearch(workspace?.id ?? null, filter)

  if (filter.q.trim() === '')
    return <p className="m-0 text-body-medium text-fg-muted">{t('prompt')}</p>
  if (search.error !== null) {
    const error = ApiError.is(search.error) ? search.error : normalizeThrown(search.error)
    return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
  }
  if (search.data === undefined) return <Skeleton height={120} radius="medium" />
  if (search.data.items.length === 0) {
    return <p className="m-0 text-body-medium text-fg-muted">{t('empty')}</p>
  }
  const pages = Math.max(1, Math.ceil(search.data.total / search.data.page_size))
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-body-small text-fg-muted">
        {t('found', { count: search.data.total })}
      </p>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {search.data.items.map((group) => (
          <Group key={`${group.kind}:${group.name}`} group={group} />
        ))}
      </ul>
      {pages > 1 ? (
        <div className="flex items-center gap-3">
          <Button
            size="small"
            disabled={filter.page <= 1}
            onClick={() => router.replace(routes.fleetSearch({ ...filter, page: filter.page - 1 }))}
          >
            {t('previous')}
          </Button>
          <span className="text-body-small text-fg-muted">
            {t('page', { page: filter.page, pages })}
          </span>
          <Button
            size="small"
            disabled={filter.page >= pages}
            onClick={() => router.replace(routes.fleetSearch({ ...filter, page: filter.page + 1 }))}
          >
            {t('next')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export function FleetSearch(): ReactNode {
  const t = useTranslations('inventory.search')
  const router = useRouter()
  const filter = parseSearchFilter(useSearchParams())
  const [q, setQ] = useState(filter.q)
  const [version, setVersion] = useState(filter.version ?? '')
  const goTo = (next: Partial<SearchFilter>) =>
    router.replace(routes.fleetSearch({ ...filter, ...next, page: 1 }))

  useDebounced(q, (next) => {
    if (next !== filter.q) goTo({ q: next })
  })
  useDebounced(version, (next) => {
    const wanted = next.trim() === '' ? undefined : next.trim()
    if (wanted !== filter.version) goTo({ version: wanted })
  })

  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-6 px-4 py-8 md:px-10 md:py-12">
      <nav className="text-body-small">
        <Link href={routes.fleet()}>{t('back')}</Link>
      </nav>
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <Input
          size="medium"
          type="search"
          value={q}
          aria-label={t('query')}
          placeholder={t('query')}
          maxLength={100}
          onChange={(event) => setQ(event.target.value)}
        />
        <Input
          size="medium"
          monospace
          value={version}
          aria-label={t('version')}
          placeholder={t('versionPlaceholder')}
          maxLength={210}
          onChange={(event) => setVersion(event.target.value)}
        />
      </div>
      <nav className="flex flex-wrap gap-1.5" aria-label={t('kindLabel')}>
        {[undefined, ...SEARCH_KINDS].map((kind) => (
          <Link
            key={kind ?? 'all'}
            href={routes.fleetSearch({ ...filter, kind, page: 1 })}
            variant="plain"
            aria-current={filter.kind === kind ? 'true' : undefined}
            className="rounded-full border border-border-default px-3 py-1 text-body-small aria-[current=true]:bg-muted"
          >
            {kind === undefined ? t('kinds.all') : t(`kinds.${kind}`)}
          </Link>
        ))}
      </nav>
      <Results filter={filter} />
    </div>
  )
}

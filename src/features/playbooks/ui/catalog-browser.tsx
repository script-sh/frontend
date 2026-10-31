'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Flash } from '@/shared/ui/flash'
import { IconClose, IconSearch } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  CATALOG_PAGE_SIZE,
  type CatalogFilter,
  exploreQuery,
  isCatalogFiltered,
  parseCatalogFilter,
} from '../model/catalog-filter'
import { OS_TARGET_LABEL, OS_TARGETS } from '../model/os-target'
import { useCatalog } from '../model/use-catalog'
import { CatalogCard } from './catalog-card'
import { Pagination } from './pagination'

const SEARCH_DELAY_MS = 300
const SKELETON_CARDS = [1, 2, 3, 4, 5, 6]

const CHIP =
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-body-small transition-colors duration-[var(--duration-fast)]'

function chipClass(active: boolean): string {
  return cn(
    CHIP,
    active
      ? 'border-[var(--borderColor-accent-emphasis)] bg-accent-muted text-fg-accent'
      : 'border-border-default bg-default text-fg-muted hover:border-border-neutral-emphasis hover:text-fg-default',
  )
}

function SearchBox({ filter }: { filter: CatalogFilter }): ReactNode {
  const t = useTranslations('playbooks.catalog')
  const router = useRouter()
  const [typed, setTyped] = useState(filter.q ?? '')
  const pushed = useRef(filter.q)

  useEffect(() => {
    if (filter.q === pushed.current) return
    pushed.current = filter.q
    setTyped(filter.q ?? '')
  }, [filter.q])

  useEffect(() => {
    const trimmed = typed.trim()
    const next = trimmed.length === 0 ? undefined : trimmed
    if (next === pushed.current) return
    const timer = setTimeout(() => {
      pushed.current = next
      router.replace(routes.explore(exploreQuery(filter, { q: next })))
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [typed, filter, router])

  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 inline-flex -translate-y-1/2 text-fg-subtle">
        <IconSearch />
      </span>
      <input
        type="search"
        value={typed}
        aria-label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        maxLength={100}
        onChange={(event) => setTyped(event.target.value)}
        className="h-[var(--control-large-size)] w-full rounded-control border border-border-default bg-control pr-3 pl-9 text-body-medium text-fg-default shadow-[var(--shadow-resting-small)] outline-none transition-[border-color,box-shadow] duration-[var(--duration-fast)] placeholder:text-fg-subtle focus:border-[var(--borderColor-accent-emphasis)] focus:shadow-[0_0_0_3px_var(--focus-ringColor)]"
      />
    </div>
  )
}

function Filters({ filter }: { filter: CatalogFilter }): ReactNode {
  const t = useTranslations('playbooks.catalog')
  const to = (change: Partial<CatalogFilter>) => routes.explore(exploreQuery(filter, change))

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <nav className="flex flex-wrap items-center gap-1.5" aria-label={t('sortLabel')}>
        {(['popular', 'recent'] as const).map((sort) => (
          <Link
            key={sort}
            href={to({ sort })}
            variant="plain"
            aria-current={filter.sort === sort ? 'true' : undefined}
            className={chipClass(filter.sort === sort)}
          >
            {t(`sort.${sort}`)}
          </Link>
        ))}
      </nav>
      <nav className="flex flex-wrap items-center gap-1.5" aria-label={t('osLabel')}>
        <Link
          href={to({ os: undefined })}
          variant="plain"
          aria-current={filter.os === undefined ? 'true' : undefined}
          className={chipClass(filter.os === undefined)}
        >
          {t('anyOs')}
        </Link>
        {OS_TARGETS.map((os) => (
          <Link
            key={os}
            href={to({ os })}
            variant="plain"
            aria-current={filter.os === os ? 'true' : undefined}
            className={chipClass(filter.os === os)}
          >
            {OS_TARGET_LABEL[os]}
          </Link>
        ))}
      </nav>
      {filter.tag === undefined ? null : (
        <Link href={to({ tag: undefined })} variant="plain" className={chipClass(true)}>
          {t('tagFilter', { tag: filter.tag })}
          <IconClose />
        </Link>
      )}
      {filter.author === undefined ? null : (
        <Link href={to({ author: undefined })} variant="plain" className={chipClass(true)}>
          {t('authorFilter', { author: filter.author })}
          <IconClose />
        </Link>
      )}
    </div>
  )
}

function Results({ filter }: { filter: CatalogFilter }): ReactNode {
  const t = useTranslations('playbooks.catalog')
  const root = useTranslations()
  const catalog = useCatalog(filter)

  if (catalog.error !== null) {
    const error = ApiError.is(catalog.error) ? catalog.error : normalizeThrown(catalog.error)
    return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
  }
  if (catalog.data === undefined) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SKELETON_CARDS.map((row) => (
          <Skeleton key={row} height={176} radius="medium" />
        ))}
      </div>
    )
  }
  if (catalog.data.total === 0) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-large border border-border-default border-dashed px-6 py-10">
        <p className="m-0 text-title-small">
          {isCatalogFiltered(filter) ? t('noMatches') : t('empty')}
        </p>
        <p className="m-0 text-body-medium text-fg-muted">
          {isCatalogFiltered(filter) ? t('noMatchesHint') : t('emptyHint')}
        </p>
        {isCatalogFiltered(filter) ? <Link href={routes.explore()}>{t('clear')}</Link> : null}
      </div>
    )
  }

  const totalPages = Math.max(1, Math.ceil(catalog.data.total / CATALOG_PAGE_SIZE))
  return (
    <>
      <ul
        aria-busy={catalog.isPlaceholderData || undefined}
        className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3"
      >
        {catalog.data.items.map((item) => (
          <li key={item.playbook_id} className="flex">
            <CatalogCard item={item} />
          </li>
        ))}
      </ul>
      <Pagination
        page={filter.page}
        totalPages={totalPages}
        hrefFor={(page) => routes.explore(exploreQuery(filter, { page }))}
      />
    </>
  )
}

export function CatalogBrowser(): ReactNode {
  const t = useTranslations('playbooks.catalog')
  const filter = parseCatalogFilter(useSearchParams())

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('subtitle')}</p>
      </header>
      <SearchBox filter={filter} />
      <Filters filter={filter} />
      <Results filter={filter} />
    </div>
  )
}

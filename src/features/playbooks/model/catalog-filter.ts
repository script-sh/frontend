import type { ExploreQuery } from '@/shared/config/routes'
import { asOsTarget } from './os-target'

export const CATALOG_PAGE_SIZE = 18

export type CatalogFilter = {
  q: string | undefined
  tag: string | undefined
  os: string | undefined
  author: string | undefined
  sort: 'popular' | 'recent'
  page: number
}

function text(value: string | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed === undefined || trimmed.length === 0 ? undefined : trimmed.slice(0, 100)
}

export function parseCatalogFilter(params: URLSearchParams): CatalogFilter {
  const page = Number.parseInt(params.get('page') ?? '', 10)
  const os = params.get('os')
  return {
    q: text(params.get('q')),
    tag: text(params.get('tag')),
    os: os === null ? undefined : (asOsTarget(os) ?? undefined),
    author: text(params.get('author')),
    sort: params.get('sort') === 'recent' ? 'recent' : 'popular',
    page: Number.isFinite(page) && page > 1 ? page : 1,
  }
}

export function exploreQuery(filter: CatalogFilter, change: Partial<CatalogFilter>): ExploreQuery {
  const next = { ...filter, page: 1, ...change }
  return {
    q: next.q,
    tag: next.tag,
    os: next.os,
    author: next.author,
    sort: next.sort,
    page: next.page,
  }
}

export function isCatalogFiltered(filter: CatalogFilter): boolean {
  return [filter.q, filter.tag, filter.os, filter.author].some((value) => value !== undefined)
}

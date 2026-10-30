import type { PlaybookFilter } from '../api/types'

export const MAX_SEARCH_LENGTH = 100

export function normalizeSearch(raw: string | null): string | undefined {
  if (raw === null) return undefined
  const trimmed = raw.trim().slice(0, MAX_SEARCH_LENGTH)
  return trimmed.length === 0 ? undefined : trimmed
}

export function readListFilter(params: { get(name: string): string | null }): PlaybookFilter {
  return { q: normalizeSearch(params.get('q')), tag: normalizeSearch(params.get('tag')) }
}

export function isFiltered(filter: PlaybookFilter): boolean {
  return filter.q !== undefined || filter.tag !== undefined
}

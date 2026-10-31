'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getCatalog, getCatalogEntry } from '../api/catalog'
import { CATALOG_PAGE_SIZE, type CatalogFilter } from './catalog-filter'

export function useCatalog(filter: CatalogFilter) {
  const params = {
    limit: CATALOG_PAGE_SIZE,
    offset: (filter.page - 1) * CATALOG_PAGE_SIZE,
    q: filter.q,
    tag: filter.tag,
    os_target: filter.os,
    author: filter.author,
    sort: filter.sort,
  }
  return useQuery({
    queryKey: queryKeys.catalog(params),
    queryFn: () => getCatalog(params),
    placeholderData: keepPreviousData,
  })
}

export function useCatalogEntry(id: string) {
  return useQuery({
    queryKey: queryKeys.catalogEntry(id),
    queryFn: () => getCatalogEntry(id),
    retry: false,
  })
}

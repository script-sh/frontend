'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { PLAYBOOK_PAGE_SIZE } from '@/shared/config/constants'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import type { ApiError } from '@/shared/lib/http/api-error'
import type { PlaybookPageResponse } from '../api/types'
import { playbooksQueryOptions } from './queries'

export type PlaybookListView = {
  page: number
  data: PlaybookPageResponse | undefined
  pending: boolean
  stale: boolean
  error: ApiError | null
  totalPages: number
  beyondLastPage: boolean
  retry(): void
}

export function parsePageParam(raw: string | null): { page: number; canonical: boolean } {
  if (raw === null) return { page: 1, canonical: true }
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) return { page: 1, canonical: false }
  return { page: parsed, canonical: parsed > 1 }
}

export function usePlaybookList(): PlaybookListView {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { page, canonical } = parsePageParam(searchParams.get('page'))

  useEffect(() => {
    if (!canonical) router.replace(routes.home())
  }, [canonical, router])

  const query = useQuery(playbooksQueryOptions(page))
  const data = query.data
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PLAYBOOK_PAGE_SIZE)) : 1

  return {
    page,
    data,
    pending: query.isPending,
    stale: query.isPlaceholderData,
    error: query.error,
    totalPages,
    beyondLastPage: data !== undefined && data.total > 0 && data.items.length === 0,
    retry: () => void query.refetch(),
  }
}

'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { PLAYBOOK_PAGE_SIZE } from '@/shared/config/constants'
import { routes } from '@/shared/config/routes'
import { useRouter, useSearchParams } from '@/shared/i18n/navigation'
import type { ApiError } from '@/shared/lib/http/api-error'
import type { PlaybookResponse, VersionPageResponse } from '../api/types'
import { playbookQueryOptions, versionsQueryOptions } from './queries'
import { parsePageParam } from './use-playbook-list'

export type VersionHistoryView = {
  page: number
  totalPages: number
  versions: VersionPageResponse | undefined
  playbook: PlaybookResponse | undefined
  pending: boolean
  stale: boolean
  error: ApiError | null
  beyondLastPage: boolean
  retry(): void
}

export function useVersionHistory(playbookId: string): VersionHistoryView {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { page, canonical } = parsePageParam(searchParams.get('page'))

  useEffect(() => {
    if (!canonical) router.replace(routes.playbookVersions(playbookId))
  }, [canonical, router, playbookId])

  const versions = useQuery(versionsQueryOptions(playbookId, page))
  const playbook = useQuery(playbookQueryOptions(playbookId))
  const data = versions.data

  return {
    page,
    totalPages: data ? Math.max(1, Math.ceil(data.total / PLAYBOOK_PAGE_SIZE)) : 1,
    versions: data,
    playbook: playbook.data,
    pending: versions.isPending || playbook.isPending,
    stale: versions.isPlaceholderData,
    error: versions.error ?? playbook.error,
    beyondLastPage: data !== undefined && data.total > 0 && data.items.length === 0,
    retry: () => {
      void versions.refetch()
      void playbook.refetch()
    },
  }
}

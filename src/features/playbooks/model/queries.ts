import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { PLAYBOOK_PAGE_SIZE } from '@/shared/config/constants'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getPlaybook } from '../api/get-playbook'
import { getVersion } from '../api/get-version'
import { getPlaybooks } from '../api/list-playbooks'
import { getVersions } from '../api/list-versions'
import type {
  PlaybookPageResponse,
  PlaybookResponse,
  VersionPageResponse,
  VersionResponse,
} from '../api/types'

export function playbooksQueryOptions(page: number) {
  return queryOptions<PlaybookPageResponse, ApiError>({
    queryKey: queryKeys.playbooks(page),
    queryFn: () =>
      getPlaybooks({ limit: PLAYBOOK_PAGE_SIZE, offset: (page - 1) * PLAYBOOK_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
}

export function playbookQueryOptions(id: string) {
  return queryOptions<PlaybookResponse, ApiError>({
    queryKey: queryKeys.playbook(id),
    queryFn: () => getPlaybook(id),
    staleTime: 0,
  })
}

export function versionsQueryOptions(id: string, page: number) {
  return queryOptions<VersionPageResponse, ApiError>({
    queryKey: queryKeys.playbookVersions(id, page),
    queryFn: () =>
      getVersions(id, { limit: PLAYBOOK_PAGE_SIZE, offset: (page - 1) * PLAYBOOK_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
}

export function versionQueryOptions(id: string) {
  return queryOptions<VersionResponse, ApiError>({
    queryKey: queryKeys.version(id),
    queryFn: () => getVersion(id),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getConsistency } from '../api/consistency'

export function useConsistency(
  workspaceId: string | null,
  label: string,
  value: string | undefined,
) {
  return useQuery({
    queryKey: queryKeys.fleetConsistency(workspaceId ?? '', label, value ?? ''),
    queryFn: () => getConsistency(workspaceId ?? '', label, value),
    enabled: workspaceId !== null && label.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  })
}

'use client'

import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'

export function useAiPermissionError(): (error: unknown) => void {
  const client = useQueryClient()
  return (error) => {
    if (ApiError.is(error) && error.status === 403) {
      void client.invalidateQueries({ queryKey: queryKeys.workspaces, exact: true })
    }
  }
}

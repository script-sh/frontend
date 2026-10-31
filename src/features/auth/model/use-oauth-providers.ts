'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getOAuthProviders } from '../api/oauth'

export function useOAuthProviders() {
  return useQuery({
    queryKey: queryKeys.oauthProviders,
    queryFn: getOAuthProviders,
    staleTime: 5 * 60_000,
    retry: false,
  })
}

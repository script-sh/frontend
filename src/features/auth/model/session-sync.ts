import type { QueryClient } from '@tanstack/react-query'
import { accessTokenStore } from '@/features/session'
import { noteAuthenticated } from '@/shared/lib/http/refresh-lock'
import { queryKeys } from '@/shared/lib/query/query-keys'
import type { AccessTokenResponse } from '../api/types'

export async function completeAuthentication(
  response: AccessTokenResponse,
  queryClient: QueryClient,
): Promise<void> {
  accessTokenStore.set(response)
  noteAuthenticated()
  await queryClient.invalidateQueries({ queryKey: queryKeys.session })
}

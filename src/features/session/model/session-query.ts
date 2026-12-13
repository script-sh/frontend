import { queryOptions } from '@tanstack/react-query'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import { queryKeys } from '@/shared/lib/query/query-keys'

export type OnboardingIntent = 'solo' | 'team' | 'company'

export type UserResponse = {
  id: number
  email: string
  username: string | null
  email_verified_at: string | null
  created_at: string
  has_password: boolean
  username_claimed: boolean
  onboarding_intent?: OnboardingIntent | null
}

export type SessionStatusResponse = { authenticated: boolean; user?: UserResponse | null }

export const sessionQueryOptions = queryOptions({
  queryKey: queryKeys.session,
  queryFn: () => apiJson<SessionStatusResponse>({ path: apiPaths.session, auth: 'optional' }),
  staleTime: 30_000,
  retry: false,
})

'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { leaveForProvider, type OAuthProvider, useOAuthProviders } from '@/features/auth'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { deleteIdentity, getIdentities, postPasswordLink } from '../api/sign-in-methods'

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useSignInMethods() {
  const queryClient = useQueryClient()
  const providers = useOAuthProviders()
  const identities = useQuery({ queryKey: queryKeys.identities, queryFn: getIdentities })

  const connect = useMutation({
    mutationFn: (provider: OAuthProvider) => leaveForProvider(provider, 'link', null),
  })
  const disconnect = useMutation({
    mutationFn: deleteIdentity,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.identities }),
  })
  const passwordLink = useMutation({ mutationFn: postPasswordLink })

  return {
    providers: providers.data ?? [],
    identities: identities.data,
    loadError: asApiError(identities.error),
    connecting: connect.isPending || connect.isSuccess ? connect.variables : undefined,
    connect: (provider: OAuthProvider) => connect.mutate(provider),
    disconnecting: disconnect.isPending ? disconnect.variables : undefined,
    disconnect: (provider: OAuthProvider) => disconnect.mutate(provider),
    actionError: asApiError(connect.error ?? disconnect.error ?? passwordLink.error),
    passwordLinkSent: passwordLink.isSuccess,
    sendingPasswordLink: passwordLink.isPending,
    sendPasswordLink: (email: string) => passwordLink.mutate(email),
  }
}

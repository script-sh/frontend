'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { leaveToLinkProvider, type OAuthProvider, useOAuthProviders } from '@/features/auth'
import type { UserResponse } from '@/features/session'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { deleteIdentity, getIdentities, postPasswordLink } from '../api/sign-in-methods'
import { useProofGate } from './use-proof-gate'

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

const EMAIL_UNVERIFIED = new ApiError({ status: 403, code: 'email_unverified', message: '' })

export function useSignInMethods(user: UserResponse) {
  const queryClient = useQueryClient()
  const providers = useOAuthProviders()
  const identities = useQuery({ queryKey: queryKeys.identities, queryFn: getIdentities })
  const [failure, setFailure] = useState<ApiError | null>(null)
  const gate = useProofGate(setFailure)
  const passwordLink = useMutation({ mutationFn: postPasswordLink })

  return {
    providers: providers.data ?? [],
    identities: identities.data,
    loadError: asApiError(identities.error),
    gate,
    connect: (provider: OAuthProvider) => {
      if (user.email_verified_at === null) {
        setFailure(EMAIL_UNVERIFIED)
        return
      }
      setFailure(null)
      gate.ask((proof) => leaveToLinkProvider(provider, proof))
    },
    disconnect: (provider: OAuthProvider) => {
      setFailure(null)
      gate.ask(async (proof) => {
        await deleteIdentity(provider, proof)
        await queryClient.invalidateQueries({ queryKey: queryKeys.identities })
      })
    },
    actionError: failure ?? asApiError(passwordLink.error),
    passwordLinkSent: passwordLink.isSuccess,
    sendingPasswordLink: passwordLink.isPending,
    sendPasswordLink: (email: string) => passwordLink.mutate(email),
  }
}

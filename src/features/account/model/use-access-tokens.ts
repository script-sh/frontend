'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type AccessToken,
  deleteAccessToken,
  getAccessTokens,
  postAccessToken,
} from '../api/access-tokens'
import { type ProofGate, useProofGate } from './use-proof-gate'

export type AccessTokensView = {
  tokens: AccessToken[] | undefined
  loadError: ApiError | null
  gate: ProofGate
  createError: ApiError | null
  revealed: { name: string; secret: string } | null
  revokingId: number | null
  create(name: string, onCreated: () => void): void
  dismissRevealed(): void
  revoke(id: number): void
  retry(): void
}

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useAccessTokens(): AccessTokensView {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: queryKeys.accessTokens, queryFn: getAccessTokens })
  const [revealed, setRevealed] = useState<{ name: string; secret: string } | null>(null)

  const [createError, setCreateError] = useState<ApiError | null>(null)
  const gate = useProofGate(setCreateError)

  const revokeMutation = useMutation({
    mutationFn: deleteAccessToken,
    onSettled: () => void queryClient.invalidateQueries({ queryKey: queryKeys.accessTokens }),
  })

  return {
    tokens: query.data?.items,
    loadError: query.data === undefined ? asApiError(query.error) : null,
    gate,
    createError,
    revealed,
    revokingId: revokeMutation.isPending ? (revokeMutation.variables ?? null) : null,
    create: (name, onCreated) => {
      setCreateError(null)
      gate.ask(async (proof) => {
        const created = await postAccessToken(name, proof)
        setRevealed({ name: created.name, secret: created.token })
        void queryClient.invalidateQueries({ queryKey: queryKeys.accessTokens })
        onCreated()
      })
    },
    dismissRevealed: () => setRevealed(null),
    revoke: (id) => revokeMutation.mutate(id),
    retry: () => void query.refetch(),
  }
}

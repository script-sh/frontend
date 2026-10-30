'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  deleteMachineToken,
  getMachineTokens,
  getPlaybookChoices,
  type MachineToken,
  type MachineTokenRequest,
  type PlaybookChoice,
  postMachineToken,
} from '../api/machine-tokens'

export type MachineTokensView = {
  tokens: MachineToken[] | undefined
  choices: PlaybookChoice[] | undefined
  loadError: ApiError | null
  creating: boolean
  createError: ApiError | null
  revealed: { name: string; secret: string } | null
  revokingId: number | null
  create(request: MachineTokenRequest, onCreated: () => void): void
  dismissRevealed(): void
  revoke(id: number): void
  retry(): void
}

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useMachineTokens(workspaceId: string): MachineTokensView {
  const queryClient = useQueryClient()
  const key = queryKeys.machineTokens(workspaceId)
  const query = useQuery({ queryKey: key, queryFn: () => getMachineTokens(workspaceId) })
  const choices = useQuery({
    queryKey: [...key, 'choices'],
    queryFn: () => getPlaybookChoices(workspaceId),
  })
  const [revealed, setRevealed] = useState<{ name: string; secret: string } | null>(null)

  const createMutation = useMutation({
    mutationFn: (request: MachineTokenRequest) => postMachineToken(workspaceId, request),
    onSuccess: (created) => {
      setRevealed({ name: created.name, secret: created.token })
      void queryClient.invalidateQueries({ queryKey: key })
    },
  })

  const revokeMutation = useMutation({
    mutationFn: (id: number) => deleteMachineToken(workspaceId, id),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  })

  return {
    tokens: query.data?.items,
    choices: choices.data?.items,
    loadError: query.data === undefined ? asApiError(query.error) : null,
    creating: createMutation.isPending,
    createError: asApiError(createMutation.error),
    revealed,
    revokingId: revokeMutation.isPending ? (revokeMutation.variables ?? null) : null,
    create: (request, onCreated) => createMutation.mutate(request, { onSuccess: onCreated }),
    dismissRevealed: () => setRevealed(null),
    revoke: (id) => revokeMutation.mutate(id),
    retry: () => void query.refetch(),
  }
}

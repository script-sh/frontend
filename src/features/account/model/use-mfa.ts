'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  getMfaStatus,
  type MfaSetup,
  type MfaStatus,
  postMfaDisable,
  postMfaEnable,
  postMfaSetup,
  postRecoveryCodes,
} from '../api/mfa'
import { useProofGate } from './use-proof-gate'

export type MfaAction = 'enable' | 'disable' | 'replace'

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useMfa() {
  const queryClient = useQueryClient()
  const status = useQuery({ queryKey: queryKeys.mfa, queryFn: getMfaStatus })
  const [setup, setSetup] = useState<MfaSetup | null>(null)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)
  const [pendingAction, setPendingAction] = useState<MfaAction | null>(null)

  const settle = (next: MfaStatus | null): void => {
    if (next !== null) queryClient.setQueryData(queryKeys.mfa, next)
    void queryClient.invalidateQueries({ queryKey: queryKeys.mfa })
  }

  const [startError, setStartError] = useState<ApiError | null>(null)
  const gate = useProofGate(setStartError)

  const act = useMutation({
    mutationFn: async ({ action, code }: { action: MfaAction; code: string }) => {
      setPendingAction(action)
      if (action === 'enable') return postMfaEnable(code)
      if (action === 'replace') return postRecoveryCodes(code)
      await postMfaDisable(code)
      return null
    },
    onSuccess: (codes, { action }) => {
      setSetup(null)
      setRecoveryCodes(codes)
      settle(
        action === 'disable' ? { enabled: false, enabled_at: null, recovery_codes_left: 0 } : null,
      )
    },
    onSettled: () => setPendingAction(null),
  })

  return {
    status: status.data,
    loadError: asApiError(status.error),
    setup,
    recoveryCodes,
    gate,
    startError,
    pendingAction,
    actionError: asApiError(act.error),
    begin: () => {
      setStartError(null)
      gate.ask(async (proof) => setSetup(await postMfaSetup(proof)))
    },
    cancelSetup: () => {
      setSetup(null)
      act.reset()
    },
    run: (action: MfaAction, code: string) => act.mutate({ action, code: code.trim() }),
    dismissRecoveryCodes: () => setRecoveryCodes(null),
  }
}

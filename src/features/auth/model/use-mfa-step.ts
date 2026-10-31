'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { Href } from '@/shared/config/routes'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { postMfaVerify } from '../api/mfa-verify'
import type { MfaChallengeResponse } from '../api/types'
import { completeAuthentication } from './session-sync'

export function useMfaStep(
  challenge: MfaChallengeResponse,
  next: Href | null,
  onExpired: () => void,
) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [code, setCode] = useState('')
  const [error, setError] = useState<ApiError | null>(null)

  const mutation = useMutation({
    mutationFn: (submitted: string) => postMfaVerify(challenge.mfa_token, submitted),
    onMutate: () => setError(null),
    onSuccess: async (response) => {
      await completeAuthentication(response, queryClient)
      router.replace(next ?? routes.home())
    },
    onError: (cause) => {
      const failure = ApiError.is(cause) ? cause : normalizeThrown(cause)
      if (failure.code === 'mfa_challenge_expired') {
        onExpired()
        return
      }
      setError(failure)
      setCode('')
    },
  })

  const trimmed = code.trim()

  return {
    code,
    error,
    pending: mutation.isPending,
    canSubmit: trimmed.length >= 6 && !mutation.isPending,
    setCode,
    submit: () => {
      if (trimmed.length >= 6) mutation.mutate(trimmed)
    },
  }
}

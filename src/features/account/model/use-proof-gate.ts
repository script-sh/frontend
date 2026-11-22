'use client'

import { useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import type { Proof } from '@/shared/lib/http/proof'

export type ProofRun = (proof: Proof) => Promise<void>

export type ProofGate = {
  open: boolean
  submitting: boolean
  error: ApiError | null
  ask(run: ProofRun): void
  submit(proof: Proof): void
  cancel(): void
}

const KEEPS_DIALOG_OPEN: ReadonlySet<string> = new Set([
  'invalid_credentials',
  'too_many_requests',
  'reauthentication_required',
])

export function asApiError(cause: unknown): ApiError {
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useProofGate(onFailure: (error: ApiError) => void): ProofGate {
  const [pending, setPending] = useState<{ run: ProofRun } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const submit = (proof: Proof): void => {
    if (pending === null || submitting) return
    setSubmitting(true)
    setError(null)
    pending
      .run(proof)
      .then(() => setPending(null))
      .catch((cause: unknown) => {
        const failure = asApiError(cause)
        if (KEEPS_DIALOG_OPEN.has(failure.code)) {
          setError(failure)
          return
        }
        setPending(null)
        onFailure(failure)
      })
      .finally(() => setSubmitting(false))
  }

  return {
    open: pending !== null,
    submitting,
    error,
    ask: (run) => {
      setError(null)
      setPending({ run })
    },
    submit,
    cancel: () => {
      if (!submitting) setPending(null)
    },
  }
}

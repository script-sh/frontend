'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'

export type TokenConfirmationState =
  | { phase: 'idle' }
  | { phase: 'submitting' }
  | { phase: 'success' }
  | { phase: 'invalid'; error: ApiError }
  | { phase: 'error'; error: ApiError }

const consumedTokens = new Set<string>()

export function useTokenConfirmation(args: {
  token: string | null
  submit: (token: string) => Promise<void>
}): TokenConfirmationState & { retry(): void } {
  const { token, submit } = args
  const [state, setState] = useState<TokenConfirmationState>({ phase: 'idle' })

  const execute = useCallback(
    (currentToken: string): void => {
      setState({ phase: 'submitting' })
      consumedTokens.add(currentToken)

      submit(currentToken)
        .then(() => {
          setState({ phase: 'success' })
        })
        .catch((cause: unknown) => {
          const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
          if (error.status === 0 || error.status === 429 || error.status >= 500) {
            consumedTokens.delete(currentToken)
            setState({ phase: 'error', error })
            return
          }
          setState({ phase: 'invalid', error })
        })
    },
    [submit],
  )

  useEffect(() => {
    if (token === null) return
    if (consumedTokens.has(token)) return
    execute(token)
  }, [token, execute])

  function retry(): void {
    if (token === null) return
    if (state.phase !== 'error') return
    execute(token)
  }

  return { ...state, retry }
}

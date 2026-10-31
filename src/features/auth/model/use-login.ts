'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { Href } from '@/shared/config/routes'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { postLogin } from '../api/login'
import { isMfaChallenge, type MfaChallengeResponse } from '../api/types'
import { type LoginSchema, loginSchema } from './schemas'
import { completeAuthentication } from './session-sync'

export function useLogin(next: Href | null) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<ApiError | null>(null)
  const [retryAfter, setRetryAfter] = useState<number | null>(null)
  const [challenge, setChallenge] = useState<MfaChallengeResponse | null>(null)

  const form = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { email: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: postLogin,
    onMutate: () => {
      setFormError(null)
    },
    onSuccess: async (response) => {
      if (isMfaChallenge(response)) {
        setChallenge(response)
        return
      }
      await completeAuthentication(response, queryClient)
      router.replace(next ?? routes.home())
    },
    onError: (cause) => {
      const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
      setFormError(error)
      if (error.code === 'too_many_requests' && error.retryAfterSeconds !== null) {
        setRetryAfter(error.retryAfterSeconds)
      }
    },
  })

  useEffect(() => {
    if (retryAfter === null || retryAfter <= 0) return undefined
    const id = setTimeout(
      () => setRetryAfter((seconds) => (seconds === null ? null : seconds - 1)),
      1000,
    )
    return () => clearTimeout(id)
  }, [retryAfter])

  const onSubmit = form.handleSubmit((values) => {
    setRetryAfter(null)
    mutation.mutate(values)
  })

  return {
    form,
    onSubmit,
    isPending: mutation.isPending,
    isLocked: mutation.isPending || (retryAfter !== null && retryAfter > 0),
    formError,
    challenge,
    leaveChallenge: () => {
      setChallenge(null)
      form.resetField('password')
    },
  }
}

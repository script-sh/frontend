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
import { postLoginCodeRequest, postLoginCodeVerify } from '../api/login-code'
import { isMfaChallenge, type MfaChallengeResponse } from '../api/types'
import { isCompleteLoginCode, normalizeLoginCode, RESEND_COOLDOWN_SECONDS } from './login-code'
import { type LoginCodeEmailSchema, loginCodeEmailSchema } from './schemas'
import { completeAuthentication } from './session-sync'

export type LoginCodeStep = 'email' | 'code'

function asApiError(cause: unknown): ApiError {
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useLoginCode(next: Href | null) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [step, setStep] = useState<LoginCodeStep>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [resendUntil, setResendUntil] = useState(0)
  const [throttledUntil, setThrottledUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [formError, setFormError] = useState<ApiError | null>(null)
  const [challenge, setChallenge] = useState<MfaChallengeResponse | null>(null)

  const form = useForm<LoginCodeEmailSchema>({
    resolver: zodResolver(loginCodeEmailSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { email: '' },
  })

  const noteFailure = (cause: unknown): void => {
    const error = asApiError(cause)
    setFormError(error)
    if (error.code === 'too_many_requests' && error.retryAfterSeconds !== null) {
      const current = Date.now()
      setNow(current)
      setThrottledUntil(current + error.retryAfterSeconds * 1000)
    }
  }

  const requestMutation = useMutation({
    mutationFn: (address: string) => postLoginCodeRequest(address),
    onMutate: () => setFormError(null),
    onSuccess: (_, address) => {
      setEmail(address)
      setCode('')
      setStep('code')
      const current = Date.now()
      setNow(current)
      setResendUntil(current + RESEND_COOLDOWN_SECONDS * 1000)
    },
    onError: noteFailure,
  })

  const verifyMutation = useMutation({
    mutationFn: (submitted: string) => postLoginCodeVerify(email, submitted),
    onMutate: () => setFormError(null),
    onSuccess: async (response) => {
      if (isMfaChallenge(response)) {
        setChallenge(response)
        return
      }
      await completeAuthentication(response, queryClient)
      router.replace(next ?? routes.home())
    },
    onError: noteFailure,
  })

  useEffect(() => {
    const until = Math.max(resendUntil, throttledUntil)
    if (until <= Date.now()) return undefined
    const id = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= until) clearInterval(id)
    }, 1000)
    return () => clearInterval(id)
  }, [resendUntil, throttledUntil])

  const resendIn = Math.max(0, Math.ceil((resendUntil - now) / 1000))
  const throttled = throttledUntil > now

  return {
    step,
    email,
    code,
    form,
    formError,
    resendIn,
    requesting: requestMutation.isPending,
    verifying: verifyMutation.isPending,
    canVerify: isCompleteLoginCode(code) && !verifyMutation.isPending && !throttled,
    canResend: resendIn === 0 && !requestMutation.isPending && !throttled,
    requestLocked: requestMutation.isPending || throttled,
    setCode: (raw: string) => setCode(normalizeLoginCode(raw)),
    requestCode: form.handleSubmit((values) => requestMutation.mutate(values.email)),
    resend: () => requestMutation.mutate(email),
    verify: () => {
      if (isCompleteLoginCode(code)) verifyMutation.mutate(code)
    },
    challenge,
    leaveChallenge: () => {
      setChallenge(null)
      setStep('email')
      setCode('')
    },
    changeEmail: () => {
      setStep('email')
      setCode('')
      setFormError(null)
    },
  }
}

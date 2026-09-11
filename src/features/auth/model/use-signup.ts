'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { postRegister } from '../api/register'
import { applyFieldErrors } from './field-errors'
import { type SignupSchema, signupSchema } from './schemas'
import { completeAuthentication } from './session-sync'

const ALLOWED_FIELDS = ['email', 'username', 'password'] as const

export function useSignup() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<ApiError | null>(null)

  const form = useForm<SignupSchema>({
    resolver: zodResolver(signupSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: { email: '', password: '', username: '' },
  })

  const mutation = useMutation({
    mutationFn: postRegister,
    onMutate: () => {
      setFormError(null)
    },
    onSuccess: async (response) => {
      await completeAuthentication(response, queryClient)
      router.replace(routes.home())
    },
    onError: (cause) => {
      const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
      const { handled } = applyFieldErrors(error, form.setError, ALLOWED_FIELDS)
      setFormError(handled ? null : error)
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    mutation.mutate(values)
  })

  return {
    form,
    onSubmit,
    isPending: mutation.isPending,
    formError,
  }
}

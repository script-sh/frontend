'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import { queryKeys } from '@/shared/lib/query/query-keys'
import type { OnboardingIntent, SessionStatusResponse, UserResponse } from './session-query'

export function putOnboardingIntent(intent: OnboardingIntent): Promise<UserResponse> {
  return apiJson<UserResponse>({
    path: apiPaths.onboardingIntent,
    method: 'PUT',
    body: { intent },
    auth: 'required',
  })
}

export function useStoreOnboardingIntent(): (intent: OnboardingIntent) => Promise<boolean> {
  const queryClient = useQueryClient()
  const store = useMutation({
    mutationFn: putOnboardingIntent,
    onSuccess: (user) =>
      queryClient.setQueryData<SessionStatusResponse>(queryKeys.session, (current) =>
        current === undefined ? current : { ...current, user },
      ),
  })
  return (intent) =>
    store.mutateAsync(intent).then(
      () => true,
      () => false,
    )
}

'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postRestore } from '../api/mint-version'
import type { VersionResponse } from '../api/types'

export function useRestoreVersion(playbookId: string) {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation<VersionResponse, ApiError, string>({
    mutationFn: (versionId) => postRestore(playbookId, versionId),
    onSuccess: (restored) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })
      void queryClient.invalidateQueries({ queryKey: ['playbook-versions', playbookId] })
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      router.push(routes.playbookVersion(playbookId, restored.id))
    },
  })
}

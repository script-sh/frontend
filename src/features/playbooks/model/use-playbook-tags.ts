'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { putPlaybookTags } from '../api/tags'

export type PlaybookTagsMutation = {
  saving: boolean
  error: ApiError | null
  save(tags: string[]): void
}

export function usePlaybookTags(playbookId: string): PlaybookTagsMutation {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (tags: string[]) => putPlaybookTags(playbookId, { tags }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.playbook(playbookId), (previous) =>
        previous === undefined ? previous : { ...previous, tags: updated.tags },
      )
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTags })
    },
  })

  return {
    saving: mutation.isPending,
    error:
      mutation.error === null
        ? null
        : ApiError.is(mutation.error)
          ? mutation.error
          : normalizeThrown(mutation.error),
    save: (tags) => mutation.mutate(tags),
  }
}

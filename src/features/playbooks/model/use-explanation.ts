import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postExplain } from '../api/explain-version'
import type { ExplanationResponse, GenerationStatus } from '../api/types'
import { withRemaining } from './generation-status'
import { generationStatusQueryOptions } from './queries'

export type Explanation = {
  available: boolean
  requested: boolean
  loading: boolean
  data: ExplanationResponse | undefined
  error: ApiError | null
  stepText: ReadonlyMap<number, string>
  request(): void
}

export function useExplanation(versionId: string, workspace: string | undefined): Explanation {
  const queryClient = useQueryClient()
  const status = useQuery(generationStatusQueryOptions(workspace)).data
  const [requested, setRequested] = useState(false)
  const query = useQuery<ExplanationResponse, ApiError>({
    queryKey: queryKeys.explanation(versionId),
    queryFn: async () => {
      const answer = await postExplain(versionId)
      queryClient.setQueryData<GenerationStatus>(queryKeys.generation(workspace ?? null), (known) =>
        withRemaining(known, answer.remaining),
      )
      return answer
    },
    enabled: requested,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const data = query.data

  return {
    available: status?.available === true,
    requested: requested || data !== undefined,
    loading: query.isFetching,
    data,
    error: query.error,
    stepText: new Map((data?.steps ?? []).map((step) => [step.index, step.text])),
    request: () => {
      if (requested) void query.refetch()
      else setRequested(true)
    },
  }
}

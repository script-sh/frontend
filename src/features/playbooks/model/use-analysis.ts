import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getAnalysis, postAnalysis } from '../api/analysis'
import type { AnalysisResponse } from '../api/types'

export const ANALYSIS_POLL_MS = 2_000

export function useAnalysis(versionId: string) {
  const queryClient = useQueryClient()
  const query = useQuery<AnalysisResponse, ApiError>({
    queryKey: queryKeys.analysis(versionId),
    queryFn: () => getAnalysis(versionId),
    enabled: versionId.length > 0,
    refetchInterval: (current) =>
      current.state.data?.status === 'pending' ? ANALYSIS_POLL_MS : false,
  })
  const retry = useMutation<AnalysisResponse, ApiError>({
    mutationFn: () => postAnalysis(versionId),
    onSuccess: (answer) => queryClient.setQueryData(queryKeys.analysis(versionId), answer),
  })
  return { query, retry }
}

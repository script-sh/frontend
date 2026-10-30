import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { AnalysisResponse } from './types'

export function getAnalysis(versionId: string): Promise<AnalysisResponse> {
  return apiJson<AnalysisResponse>({ path: apiPaths.versionAnalysis(versionId), auth: 'required' })
}

export function postAnalysis(versionId: string): Promise<AnalysisResponse> {
  return apiJson<AnalysisResponse>({
    path: apiPaths.versionAnalysis(versionId),
    method: 'POST',
    auth: 'required',
  })
}

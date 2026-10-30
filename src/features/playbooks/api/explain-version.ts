import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { ExplanationResponse } from './types'

export function postExplain(versionId: string): Promise<ExplanationResponse> {
  return apiJson<ExplanationResponse>({
    path: apiPaths.versionExplain(versionId),
    method: 'POST',
    auth: 'required',
  })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { CompileTargetValue, TargetResponse } from './types'

export function getTarget(versionId: string, target: CompileTargetValue): Promise<TargetResponse> {
  return apiJson<TargetResponse>({
    path: apiPaths.versionTarget(versionId, target),
    auth: 'required',
  })
}

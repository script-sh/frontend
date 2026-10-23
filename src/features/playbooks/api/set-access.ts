import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { AccessRequest, PlaybookSummaryResponse } from './types'

export function patchPlaybookAccess(
  id: string,
  body: AccessRequest,
): Promise<PlaybookSummaryResponse> {
  return apiJson<PlaybookSummaryResponse>({
    path: apiPaths.playbookAccess(id),
    method: 'PATCH',
    body,
    auth: 'required',
  })
}

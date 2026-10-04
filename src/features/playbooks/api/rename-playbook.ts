import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookSummaryResponse, RenamePlaybookRequest } from './types'

export function patchPlaybook(
  id: string,
  body: RenamePlaybookRequest,
): Promise<PlaybookSummaryResponse> {
  return apiJson<PlaybookSummaryResponse>({
    path: apiPaths.playbook(id),
    method: 'PATCH',
    body,
    auth: 'required',
  })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookSummaryResponse } from './types'

export function postPlaybookMove(
  id: string,
  workspaceId: string,
): Promise<PlaybookSummaryResponse> {
  return apiJson<PlaybookSummaryResponse>({
    path: apiPaths.playbookMove(id),
    method: 'POST',
    body: { workspace_id: workspaceId },
    auth: 'required',
  })
}

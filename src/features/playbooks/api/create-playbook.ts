import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { NewPlaybookRequest, PlaybookResponse } from './types'

const PUBLISH_TIMEOUT_MS = 30_000

export function postPlaybook(body: NewPlaybookRequest): Promise<PlaybookResponse> {
  return apiJson<PlaybookResponse>({
    path: apiPaths.playbooks,
    method: 'POST',
    body,
    auth: 'required',
    timeoutMs: PUBLISH_TIMEOUT_MS,
  })
}

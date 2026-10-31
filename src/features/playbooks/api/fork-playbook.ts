import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { ForkRequest, PlaybookResponse } from './types'

export function postFork(body: ForkRequest): Promise<PlaybookResponse> {
  return apiJson<PlaybookResponse>({
    path: apiPaths.playbookFork,
    method: 'POST',
    body,
    auth: 'required',
  })
}

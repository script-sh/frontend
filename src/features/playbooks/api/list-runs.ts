import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { RunListResponse } from './types'

export const RUN_HISTORY = 100

export function getRuns(playbookId: string): Promise<RunListResponse> {
  return apiJson<RunListResponse>({
    path: apiPaths.playbookRuns(playbookId, RUN_HISTORY),
    auth: 'required',
  })
}

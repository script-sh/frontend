import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { RunListResponse } from './types'

export const RECENT_RUNS = 10

export function getRuns(playbookId: string): Promise<RunListResponse> {
  return apiJson<RunListResponse>({
    path: apiPaths.playbookRuns(playbookId, RECENT_RUNS),
    auth: 'required',
  })
}

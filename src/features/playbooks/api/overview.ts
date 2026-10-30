import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PullsResponse } from './types'

export type OverviewResponse = {
  playbooks: number
  private: number
  versions: number
  tags: number
  pulls: PullsResponse
  most_pulled: { id: string; title: string; count: number }[]
  recently_updated: { id: string; title: string; updated_at: string }[]
}

export function getOverview(workspace: string | null): Promise<OverviewResponse> {
  return apiJson<OverviewResponse>({ path: apiPaths.overview(workspace), auth: 'required' })
}

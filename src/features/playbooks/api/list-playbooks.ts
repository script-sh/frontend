import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookPageResponse } from './types'

export function getPlaybooks(q: { limit: number; offset: number }): Promise<PlaybookPageResponse> {
  return apiJson<PlaybookPageResponse>({ path: apiPaths.playbookList(q), auth: 'required' })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookFilter, PlaybookPageResponse } from './types'

export function getPlaybooks(
  q: { limit: number; offset: number; workspace: string | null } & PlaybookFilter,
): Promise<PlaybookPageResponse> {
  return apiJson<PlaybookPageResponse>({ path: apiPaths.playbookList(q), auth: 'required' })
}

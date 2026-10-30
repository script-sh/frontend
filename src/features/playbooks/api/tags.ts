import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookSummaryResponse, TagListResponse, TagsRequest } from './types'

export function putPlaybookTags(id: string, body: TagsRequest): Promise<PlaybookSummaryResponse> {
  return apiJson<PlaybookSummaryResponse>({
    path: apiPaths.playbookTags(id),
    method: 'PUT',
    body,
    auth: 'required',
  })
}

export function getTags(workspace: string | null): Promise<TagListResponse> {
  return apiJson<TagListResponse>({ path: apiPaths.tags(workspace), auth: 'required' })
}

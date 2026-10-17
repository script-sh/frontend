import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { VersionPageResponse } from './types'

export function getVersions(
  id: string,
  q: { limit: number; offset: number },
): Promise<VersionPageResponse> {
  return apiJson<VersionPageResponse>({
    path: apiPaths.playbookVersionList(id, q),
    auth: 'required',
  })
}

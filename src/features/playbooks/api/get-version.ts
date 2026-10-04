import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { VersionResponse } from './types'

export function getVersion(versionId: string): Promise<VersionResponse> {
  return apiJson<VersionResponse>({ path: apiPaths.version(versionId), auth: 'required' })
}

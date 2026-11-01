import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { NewVersionRequest, VersionResponse } from './types'

const PUBLISH_TIMEOUT_MS = 30_000

export function postRestore(id: string, versionId: string): Promise<VersionResponse> {
  return apiJson<VersionResponse>({
    path: apiPaths.playbookRestore(id),
    method: 'POST',
    body: { version_id: versionId },
    auth: 'required',
    timeoutMs: PUBLISH_TIMEOUT_MS,
  })
}

export function postVersion(id: string, body: NewVersionRequest): Promise<VersionResponse> {
  return apiJson<VersionResponse>({
    path: apiPaths.playbookVersions(id),
    method: 'POST',
    body,
    auth: 'required',
    timeoutMs: PUBLISH_TIMEOUT_MS,
  })
}

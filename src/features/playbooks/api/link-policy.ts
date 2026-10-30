import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type LinkLimits = { expires_at: string | null; max_pulls: number | null; pulls_used: number }

export type LimitsRequest = { expires_at?: string; max_pulls?: number }

export type VersionHold = {
  held: boolean
  reason: 'policy' | 'analysis' | null
  rules: { step_index: number; kind: string; value: string }[]
  verdict: string | null
  releasable: boolean
  released_by: string | null
  released_at: string | null
}

export function getLimits(versionId: string): Promise<LinkLimits> {
  return apiJson<LinkLimits>({ path: apiPaths.versionLimits(versionId), auth: 'required' })
}

export function putLimits(versionId: string, body: LimitsRequest): Promise<LinkLimits> {
  return apiJson<LinkLimits>({
    path: apiPaths.versionLimits(versionId),
    method: 'PUT',
    body,
    auth: 'required',
  })
}

export function getHold(versionId: string): Promise<VersionHold> {
  return apiJson<VersionHold>({ path: apiPaths.versionHold(versionId), auth: 'required' })
}

export function postRelease(versionId: string): Promise<void> {
  return apiVoid({ path: apiPaths.versionRelease(versionId), method: 'POST', auth: 'required' })
}

export function deleteRelease(versionId: string): Promise<void> {
  return apiVoid({ path: apiPaths.versionRelease(versionId), method: 'DELETE', auth: 'required' })
}

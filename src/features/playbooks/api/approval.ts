import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type VersionApproval = {
  state: 'pending' | 'approved' | 'rejected'
  requested_by: string | null
  requested_at: string | null
  decided_by: string | null
  decided_at: string | null
  reason: string | null
  can_decide: boolean
}

export function getApproval(versionId: string): Promise<VersionApproval> {
  return apiJson<VersionApproval>({ path: apiPaths.versionApproval(versionId), auth: 'required' })
}

export function postDecision(
  versionId: string,
  body: { decision: 'approve' | 'reject'; reason?: string },
): Promise<void> {
  return apiVoid({
    path: apiPaths.versionApproval(versionId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

import type { LimitsRequest } from '../api/link-policy'

export function limitsRequest(expiresLocal: string, maxPulls: string): LimitsRequest | null {
  const request: LimitsRequest = {}
  if (expiresLocal.trim() !== '') {
    const at = new Date(expiresLocal)
    if (Number.isNaN(at.getTime())) return null
    request.expires_at = at.toISOString()
  }
  if (maxPulls.trim() !== '') {
    const count = Number(maxPulls)
    if (!Number.isInteger(count) || count < 1) return null
    request.max_pulls = count
  }
  return request.expires_at === undefined && request.max_pulls === undefined ? null : request
}

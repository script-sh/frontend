import type { LinkedIdentity } from '@/features/auth'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export async function getIdentities(): Promise<LinkedIdentity[]> {
  const body = await apiJson<{ items: LinkedIdentity[] }>({
    path: apiPaths.identities,
    auth: 'required',
  })
  return body.items
}

export function deleteIdentity(provider: string): Promise<void> {
  return apiVoid({ path: apiPaths.identity(provider), method: 'DELETE', auth: 'required' })
}

export function postPasswordLink(email: string): Promise<void> {
  return apiVoid({ path: apiPaths.passwordForgot, method: 'POST', body: { email }, auth: 'none' })
}

export function postClaimUsername(username: string): Promise<void> {
  return apiVoid({
    path: apiPaths.claimUsername,
    method: 'POST',
    body: { username },
    auth: 'required',
  })
}

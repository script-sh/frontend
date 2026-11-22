import type { LinkedIdentity } from '@/features/auth'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { Proof } from '@/shared/lib/http/proof'

export async function getIdentities(): Promise<LinkedIdentity[]> {
  const body = await apiJson<{ items: LinkedIdentity[] }>({
    path: apiPaths.identities,
    auth: 'required',
  })
  return body.items
}

export function deleteIdentity(provider: string, proof: Proof): Promise<void> {
  return apiVoid({
    path: apiPaths.identity(provider),
    method: 'DELETE',
    body: proof,
    auth: 'required',
    retryOn401: false,
  })
}

export function postProofCodeRequest(email: string): Promise<void> {
  return apiVoid({
    path: apiPaths.loginCodeRequest,
    method: 'POST',
    body: { email },
    auth: 'none',
  })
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

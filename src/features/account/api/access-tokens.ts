import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { Proof } from '@/shared/lib/http/proof'

export type AccessToken = {
  id: number
  name: string
  prefix: string
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

export type CreatedAccessToken = AccessToken & { token: string }

export function getAccessTokens(): Promise<{ items: AccessToken[] }> {
  return apiJson<{ items: AccessToken[] }>({ path: apiPaths.accessTokens, auth: 'required' })
}

export function postAccessToken(name: string, proof: Proof): Promise<CreatedAccessToken> {
  return apiJson<CreatedAccessToken>({
    path: apiPaths.accessTokens,
    method: 'POST',
    body: { name, ...proof },
    auth: 'required',
    retryOn401: false,
  })
}

export function deleteAccessToken(id: number): Promise<void> {
  return apiVoid({ path: apiPaths.accessToken(id), method: 'DELETE', auth: 'required' })
}

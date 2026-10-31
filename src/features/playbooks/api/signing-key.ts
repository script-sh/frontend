import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { SigningKeyResponse } from './types'

export function getSigningKey(): Promise<SigningKeyResponse> {
  return apiJson<SigningKeyResponse>({ path: apiPaths.signingKey, auth: 'none' })
}

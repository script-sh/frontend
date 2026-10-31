import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { AccessTokenResponse } from './types'

export function postMfaVerify(mfaToken: string, code: string): Promise<AccessTokenResponse> {
  return apiJson<AccessTokenResponse>({
    path: apiPaths.mfaVerify,
    method: 'POST',
    body: { mfa_token: mfaToken, code },
    auth: 'none',
  })
}

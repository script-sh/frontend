import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { AccessTokenResponse } from './types'

export function postLoginCodeRequest(email: string): Promise<void> {
  return apiVoid({
    path: apiPaths.loginCodeRequest,
    method: 'POST',
    body: { email },
    auth: 'none',
  })
}

export function postLoginCodeVerify(email: string, code: string): Promise<AccessTokenResponse> {
  return apiJson<AccessTokenResponse>({
    path: apiPaths.loginCodeVerify,
    method: 'POST',
    body: { email, code },
    auth: 'none',
  })
}

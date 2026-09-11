import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'

export function postConfirmVerification(token: string): Promise<void> {
  return apiVoid({
    path: apiPaths.verifyEmailConfirm,
    method: 'POST',
    body: { token },
    auth: 'none',
  })
}

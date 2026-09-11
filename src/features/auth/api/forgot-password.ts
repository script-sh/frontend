import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'

export function postForgotPassword(email: string): Promise<void> {
  return apiVoid({
    path: apiPaths.passwordForgot,
    method: 'POST',
    body: { email },
    auth: 'none',
  })
}

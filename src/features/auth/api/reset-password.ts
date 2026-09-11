import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'

export function postResetPassword(input: { token: string; newPassword: string }): Promise<void> {
  return apiVoid({
    path: apiPaths.passwordReset,
    method: 'POST',
    body: { token: input.token, new_password: input.newPassword },
    auth: 'none',
  })
}

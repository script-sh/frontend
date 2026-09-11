import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'

export function postRequestVerification(): Promise<void> {
  return apiVoid({
    path: apiPaths.verifyEmailRequest,
    method: 'POST',
    auth: 'required',
  })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'

export function postConfirmReactivation(token: string): Promise<void> {
  return apiVoid({
    path: apiPaths.reactivateConfirm,
    method: 'POST',
    body: { token },
    auth: 'none',
  })
}

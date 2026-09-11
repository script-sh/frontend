import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { EmailCheckResponse } from './types'

export function postCheckEmail(email: string): Promise<EmailCheckResponse> {
  return apiJson<EmailCheckResponse>({
    path: apiPaths.checkEmail,
    method: 'POST',
    body: { email },
    auth: 'none',
  })
}

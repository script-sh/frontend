import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { LoginSchema } from '../model/schemas'
import type { AccessTokenResponse } from './types'

export function postLogin(values: LoginSchema): Promise<AccessTokenResponse> {
  return apiJson<AccessTokenResponse>({
    path: apiPaths.login,
    method: 'POST',
    body: { email: values.email, password: values.password },
    auth: 'none',
  })
}

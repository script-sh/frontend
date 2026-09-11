import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { SignupSchema } from '../model/schemas'
import type { AccessTokenResponse } from './types'

export function postRegister(values: SignupSchema): Promise<AccessTokenResponse> {
  return apiJson<AccessTokenResponse>({
    path: apiPaths.register,
    method: 'POST',
    body: { email: values.email, username: values.username, password: values.password },
    auth: 'none',
  })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { LoginSchema } from '../model/schemas'
import type { SignInResponse } from './types'

export function postLogin(values: LoginSchema): Promise<SignInResponse> {
  return apiJson<SignInResponse>({
    path: apiPaths.login,
    method: 'POST',
    body: { email: values.email, password: values.password },
    auth: 'none',
  })
}

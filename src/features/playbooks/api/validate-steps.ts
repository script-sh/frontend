import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { ValidateRequest, ValidateResponse } from './types'

export function postValidate(body: ValidateRequest): Promise<ValidateResponse> {
  return apiJson<ValidateResponse>({
    path: apiPaths.playbookValidate,
    method: 'POST',
    body,
    auth: 'required',
  })
}

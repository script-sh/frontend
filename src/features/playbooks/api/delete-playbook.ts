import { apiPaths } from '@/shared/config/api-paths'
import { apiVoid } from '@/shared/lib/http/client'
import type { DeletePlaybookRequest } from './types'

export function postPlaybookDelete(id: string, body: DeletePlaybookRequest): Promise<void> {
  return apiVoid({
    path: apiPaths.playbookDelete(id),
    method: 'POST',
    body,
    auth: 'required',
  })
}

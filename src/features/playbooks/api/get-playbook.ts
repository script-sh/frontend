import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { PlaybookResponse } from './types'

export function getPlaybook(id: string): Promise<PlaybookResponse> {
  return apiJson<PlaybookResponse>({ path: apiPaths.playbook(id), auth: 'required' })
}

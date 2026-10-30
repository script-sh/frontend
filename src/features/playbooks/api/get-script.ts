import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { ScriptResponse } from './types'

export function getVersionScript(versionId: string): Promise<ScriptResponse> {
  return apiJson<ScriptResponse>({ path: apiPaths.versionScript(versionId), auth: 'required' })
}

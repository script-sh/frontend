import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { GenerateRequest, GenerateResponse, GenerationStatus } from './types'

export function getGenerationStatus(workspace: string | null): Promise<GenerationStatus> {
  return apiJson<GenerationStatus>({ path: apiPaths.generation(workspace), auth: 'required' })
}

export function postGenerate(
  body: GenerateRequest,
  signal?: AbortSignal,
): Promise<GenerateResponse> {
  return apiJson<GenerateResponse>({
    path: apiPaths.playbookGenerate,
    method: 'POST',
    body,
    auth: 'required',
    ...(signal === undefined ? {} : { signal }),
  })
}

import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { GenerateRequest, GenerateResponse, GenerationStatus } from './types'

export function getGenerationStatus(): Promise<GenerationStatus> {
  return apiJson<GenerationStatus>({ path: apiPaths.generation, auth: 'required' })
}

export function postGenerate(body: GenerateRequest): Promise<GenerateResponse> {
  return apiJson<GenerateResponse>({
    path: apiPaths.playbookGenerate,
    method: 'POST',
    body,
    auth: 'required',
  })
}

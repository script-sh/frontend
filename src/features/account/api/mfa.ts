import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type MfaStatus = {
  enabled: boolean
  enabled_at: string | null
  recovery_codes_left: number
}

export type MfaSetup = { secret: string; otpauth_uri: string }

type RecoveryCodes = { recovery_codes: string[] }

export function getMfaStatus(): Promise<MfaStatus> {
  return apiJson<MfaStatus>({ path: apiPaths.mfa, auth: 'required' })
}

export function postMfaSetup(): Promise<MfaSetup> {
  return apiJson<MfaSetup>({ path: apiPaths.mfaSetup, method: 'POST', auth: 'required' })
}

export async function postMfaEnable(code: string): Promise<string[]> {
  const body = await apiJson<RecoveryCodes>({
    path: apiPaths.mfaEnable,
    method: 'POST',
    body: { code },
    auth: 'required',
  })
  return body.recovery_codes
}

export function postMfaDisable(code: string): Promise<void> {
  return apiVoid({ path: apiPaths.mfaDisable, method: 'POST', body: { code }, auth: 'required' })
}

export async function postRecoveryCodes(code: string): Promise<string[]> {
  const body = await apiJson<RecoveryCodes>({
    path: apiPaths.mfaRecoveryCodes,
    method: 'POST',
    body: { code },
    auth: 'required',
  })
  return body.recovery_codes
}

export type DictationError = { code: string; retryAfterSeconds: number | null }

export type DictationCopy = { key: string; retryable: boolean; refetchState: boolean }

const RETRY = (key: string): DictationCopy => ({ key, retryable: true, refetchState: false })
const DISCARD = (key: string): DictationCopy => ({ key, retryable: false, refetchState: false })
const REFETCH = (key: string): DictationCopy => ({ key, retryable: false, refetchState: true })

const COPY: Readonly<Record<string, DictationCopy>> = {
  dictation_rate_limited: RETRY('errors.rateLimited'),
  dictation_busy: RETRY('errors.busy'),
  audio_upload_timeout: RETRY('errors.uploadSlow'),
  ai_rate_limited: RETRY('errors.providerBusy'),
  ai_provider_down: RETRY('errors.providerDown'),
  ai_allowance_unavailable: RETRY('errors.allowanceUnavailable'),
  network: RETRY('errors.network'),
  client_timeout: DISCARD('errors.didNotReturn'),
  payload_too_large: DISCARD('errors.tooLarge'),
  invalid_audio_form: DISCARD('errors.unreadable'),
  unsupported_audio: DISCARD('errors.unreadable'),
  audio_unreadable: DISCARD('errors.unreadable'),
  audio_too_short: DISCARD('errors.tooShort'),
  audio_too_long: DISCARD('errors.tooLong'),
  ai_budget_exceeded: DISCARD('errors.budget'),
  ai_cost_unknown: DISCARD('errors.budget'),
  ai_person_limit_reached: DISCARD('errors.personLimit'),
  ai_allowance_spent: REFETCH('errors.allowanceSpent'),
  ai_provider_disabled: REFETCH('errors.modelNotWorking'),
  ai_providers_disabled: REFETCH('errors.modelNotWorking'),
  ai_invalid_key: REFETCH('errors.modelNotWorking'),
  ai_insufficient_funds: REFETCH('errors.modelNotWorking'),
  transcription_unavailable: REFETCH('errors.unavailable'),
  assistant_disabled: REFETCH('errors.disabled'),
  too_short: DISCARD('errors.tooShort'),
  permission_denied: DISCARD('errors.permission'),
  no_device: DISCARD('errors.noDevice'),
  device_busy: DISCARD('errors.deviceBusy'),
  recorder_failed: DISCARD('errors.recorder'),
  nothing_heard: DISCARD('nothingHeard'),
}

export function dictationCopy(error: DictationError): DictationCopy {
  return COPY[error.code] ?? DISCARD('errors.generic')
}

export function deviceErrorCode(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission_denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no_device'
  if (name === 'NotReadableError') return 'device_busy'
  return 'recorder_failed'
}

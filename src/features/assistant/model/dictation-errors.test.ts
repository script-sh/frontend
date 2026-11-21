import { describe, expect, it } from 'vitest'
import { deviceErrorCode, dictationCopy } from './dictation-errors'

const copy = (code: string) => dictationCopy({ code, retryAfterSeconds: null })

describe('dictationCopy', () => {
  it('keeps the clip for the failures where the request never cost anything or may be tried again', () => {
    for (const code of [
      'dictation_rate_limited',
      'dictation_busy',
      'audio_upload_timeout',
      'ai_rate_limited',
      'ai_provider_down',
      'ai_allowance_unavailable',
      'network',
    ]) {
      expect(copy(code).retryable, code).toBe(true)
    }
  })

  it('discards the clip for everything else, a client timeout and an unknown code included', () => {
    for (const code of [
      'client_timeout',
      'transcription_unavailable',
      'audio_unreadable',
      'audio_too_long',
      'ai_budget_exceeded',
      'ai_insufficient_funds',
      'something_new',
    ]) {
      expect(copy(code).retryable, code).toBe(false)
    }
    expect(copy('client_timeout').key).toBe('errors.didNotReturn')
    expect(copy('something_new').key).toBe('errors.generic')
  })

  it('asks for a fresh assistant state exactly where the mic or composer must change', () => {
    for (const code of [
      'transcription_unavailable',
      'assistant_disabled',
      'ai_provider_disabled',
      'ai_providers_disabled',
      'ai_invalid_key',
      'ai_insufficient_funds',
      'ai_allowance_spent',
    ]) {
      expect(copy(code).refetchState, code).toBe(true)
    }
    for (const code of [
      'audio_too_short',
      'ai_provider_down',
      'dictation_busy',
      'client_timeout',
    ]) {
      expect(copy(code).refetchState, code).toBe(false)
    }
  })

  it('maps device failures to their own sentences', () => {
    expect(deviceErrorCode(new DOMException('', 'NotAllowedError'))).toBe('permission_denied')
    expect(deviceErrorCode(new DOMException('', 'SecurityError'))).toBe('permission_denied')
    expect(deviceErrorCode(new DOMException('', 'NotFoundError'))).toBe('no_device')
    expect(deviceErrorCode(new DOMException('', 'NotReadableError'))).toBe('device_busy')
    expect(deviceErrorCode(new Error('x'))).toBe('recorder_failed')
    expect(copy('permission_denied').key).toBe('errors.permission')
  })
})

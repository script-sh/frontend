import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'
import { ERROR_CODES, errorCopyKeyFor, PAUSE_REASONS, pauseCopyKey } from './pause-copy'

const lookup = (messages: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], messages)

describe('pause and error sentences', () => {
  it('has a sentence in both locales for every code the server can send', () => {
    for (const reason of PAUSE_REASONS) {
      const { key } = pauseCopyKey(reason)
      expect(typeof lookup(en, key), key).toBe('string')
      expect(typeof lookup(ru, key), key).toBe('string')
    }
    for (const code of ERROR_CODES) {
      const key = errorCopyKeyFor(code)
      expect(typeof lookup(en, key), key).toBe('string')
      expect(typeof lookup(ru, key), key).toBe('string')
    }
  })

  it('falls back to a sentence that carries the unknown code', () => {
    const pause = pauseCopyKey('brand_new_reason')
    expect(pause.key).toBe('assistant.pause.unknown')
    expect(lookup(en, pause.key)).toContain('{code}')
    const error = errorCopyKeyFor('brand_new_code')
    expect(error).toBe('assistant.errors.unknown')
    expect(lookup(en, error)).toContain('{code}')
  })
})

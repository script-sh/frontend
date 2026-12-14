import { describe, expect, it } from 'vitest'
import { parseRange } from './range'

describe('parseRange', () => {
  it.each([null, '', '2h', '24H', '../etc'])('falls back to a day for %s', (value) => {
    expect(parseRange(value)).toBe('24h')
  })

  it('keeps a known range', () => {
    expect(parseRange('7d')).toBe('7d')
  })
})

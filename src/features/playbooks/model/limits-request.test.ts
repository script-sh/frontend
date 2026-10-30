import { describe, expect, it } from 'vitest'
import { limitsRequest } from './limits-request'

describe('limitsRequest', () => {
  it('leaves an empty field out, so it keeps its value instead of being cleared', () => {
    expect(limitsRequest('', '1')).toEqual({ max_pulls: 1 })
  })

  it('sends nothing for a count that is not a whole positive number', () => {
    expect(limitsRequest('', '0')).toBeNull()
    expect(limitsRequest('', '2.5')).toBeNull()
  })

  it('sends the expiry as an absolute instant', () => {
    const request = limitsRequest('2026-12-01T10:00', '')
    expect(request?.expires_at).toBe(new Date('2026-12-01T10:00').toISOString())
  })
})

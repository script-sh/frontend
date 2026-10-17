import { describe, expect, it } from 'vitest'
import { MAX_REQUEST_BYTES } from '@/shared/config/constants'
import { exceedsBodyLimit, requestByteLength } from './body-size'

const ENVELOPE_BYTES = '{"s":""}'.length
const CYRILLIC_BYTES = 2
const FILLER = 'я'.repeat((MAX_REQUEST_BYTES - ENVELOPE_BYTES) / CYRILLIC_BYTES)

describe('exceedsBodyLimit', () => {
  it('compares bytes, not characters, at both sides of the boundary', () => {
    const atLimit = { s: FILLER }
    const overByOneByte = { s: `${FILLER}x` }

    expect(requestByteLength(atLimit)).toBe(MAX_REQUEST_BYTES)
    expect(exceedsBodyLimit(atLimit)).toBe(false)
    expect(requestByteLength(overByOneByte)).toBe(MAX_REQUEST_BYTES + 1)
    expect(exceedsBodyLimit(overByOneByte)).toBe(true)
  })
})

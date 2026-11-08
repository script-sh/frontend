import { describe, expect, it } from 'vitest'
import type { GenerationStatus } from '../api/types'
import { generationFailure, remainingToday, withRemaining } from './generation-status'

const platform: GenerationStatus = {
  available: true,
  daily_limit: 5,
  used: 2,
  source: 'platform',
  model: 'gpt-4o-mini',
}
const own: GenerationStatus = {
  available: true,
  daily_limit: null,
  used: null,
  source: 'workspace',
  model: 'anthropic/claude',
}

describe('generation status', () => {
  it('never tells someone their daily allowance is gone when the provider throttled them', () => {
    expect(generationFailure('ai_rate_limited', 429)).toBe('providerBusy')
    expect(generationFailure('too_many_requests', 429)).toBe('quota')
  })

  it('has no count to show or to spend on a workspace route', () => {
    expect(remainingToday(own)).toBeNull()
    expect(remainingToday(platform)).toBe(3)
    expect(withRemaining(own, 4)).toBe(own)
  })

  it('keeps the count when an answer came from the workspace or the cache', () => {
    expect(withRemaining(platform, null)).toBe(platform)
    expect(withRemaining(platform, 1)?.used).toBe(4)
  })
})

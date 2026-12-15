import { describe, expect, it } from 'vitest'
import { coveragePercent, toneOf, toneOfScore } from './grade'

describe('health grade', () => {
  it('draws a score on the same boundaries as the server grades it', () => {
    expect([toneOfScore(90), toneOfScore(89), toneOfScore(70), toneOfScore(69)]).toEqual([
      'success',
      'attention',
      'attention',
      'danger',
    ])
  })

  it('shows a silent machine as neutral, never as a failure', () => {
    expect(toneOf('unknown')).toBe('neutral')
  })

  it('keeps coverage inside 0 and 100', () => {
    expect([coveragePercent(1.4), coveragePercent(-1), coveragePercent(0.416)]).toEqual([
      100, 0, 42,
    ])
  })
})

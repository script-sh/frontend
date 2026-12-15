import { describe, expect, it } from 'vitest'
import { bandOf, worstDay } from './availability'

describe('availability bands', () => {
  it('treats a day with no data as unknown, never as down, and bands at 99 and 90', () => {
    expect([null, 100, 99, 98.9, 90, 89.9, 0].map(bandOf)).toEqual([
      'unknown',
      'up',
      'up',
      'degraded',
      'degraded',
      'down',
      'down',
    ])
  })

  it('finds the worst known day and ignores the unknown ones', () => {
    const days = [
      { day: '2026-12-01', up_percent: null },
      { day: '2026-12-02', up_percent: 97 },
      { day: '2026-12-03', up_percent: 40 },
    ]
    expect(worstDay(days)?.day).toBe('2026-12-03')
    expect(worstDay([{ day: '2026-12-01', up_percent: null }])).toBeNull()
  })
})

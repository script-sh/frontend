import { describe, expect, it } from 'vitest'
import { direction, gradeSegments, trendLine } from './dashboard'

describe('grade bar', () => {
  it('keeps the fixed order, drops empty grades and shares add up to one', () => {
    const segments = gradeSegments({ critical: 1, good: 6, unknown: 1, fair: 0 })
    expect(segments.map((segment) => segment.grade)).toEqual(['good', 'critical', 'unknown'])
    expect(segments.reduce((sum, segment) => sum + segment.share, 0)).toBeCloseTo(1)
  })

  it('draws nothing for an empty fleet and ignores a negative count instead of inverting the bar', () => {
    expect(gradeSegments({})).toEqual([])
    expect(gradeSegments({ good: -4, fair: 2 }).map((segment) => segment.grade)).toEqual(['fair'])
  })
})

describe('trend line', () => {
  it('is ordered by day whatever the order it arrives in, and higher is up', () => {
    const line = trendLine(
      [
        { day: '2026-12-03', score: 90 },
        { day: '2026-12-01', score: 10 },
      ],
      100,
      50,
    )
    const [first, second] = line.points.split(' ').map((pair) => pair.split(',').map(Number))
    expect(first?.[0]).toBeLessThan(second?.[0] ?? 0)
    expect(first?.[1]).toBeGreaterThan(second?.[1] ?? 0)
  })

  it('puts a single day in the middle, clamps a score out of range and has no last point when empty', () => {
    expect(trendLine([{ day: '2026-12-01', score: 140 }], 100, 50).last).toEqual({ x: 50, y: 6 })
    expect(trendLine([], 100, 50)).toEqual({ points: '', last: null })
  })
})

describe('direction', () => {
  it('needs two days and ignores a wobble under three points', () => {
    expect(direction([{ day: '2026-12-01', score: 50 }])).toBeNull()
    const days = (a: number, b: number) => [
      { day: '2026-12-01', score: a },
      { day: '2026-12-02', score: b },
    ]
    expect([direction(days(80, 82)), direction(days(80, 70)), direction(days(60, 75))]).toEqual([
      'flat',
      'down',
      'up',
    ])
  })
})

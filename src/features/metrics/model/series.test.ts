import { describe, expect, it } from 'vitest'
import type { MetricPoint } from '../api/metrics'
import { formatRate, latest, memoryPercent, rowsOf, sparkSegments } from './series'

describe('sparkSegments', () => {
  it('breaks the line at a gap instead of drawing across an outage', () => {
    const segments = sparkSegments([10, 20, null, null, 30, 40], 100, 100, 28)

    expect(segments).toHaveLength(2)
    expect(segments[0]?.map((point) => point.x)).toEqual([0, 20])
    expect(segments[1]?.map((point) => point.x)).toEqual([80, 100])
  })

  it('clamps a value above the ceiling to the top of the box', () => {
    expect(sparkSegments([150, 50], 100, 100, 28)[0]?.[0]?.y).toBe(0)
  })

  it('draws nothing for a single point', () => {
    expect(sparkSegments([40], 100, 100, 28)).toEqual([])
  })
})

describe('rowsOf', () => {
  const points: MetricPoint[] = [
    { at: '2026-12-14T10:00:00Z', values: { cpu_avg: 12 } },
    { at: '2026-12-14T10:01:00Z', values: null },
  ]

  it('turns a gap point into a row of nulls so the chart draws a break', () => {
    const rows = rowsOf(points, ['cpu_avg'], (values) => ({ cpu_avg: values.cpu_avg ?? null }))

    expect(rows[0]?.cpu_avg).toBe(12)
    expect(rows[1]?.cpu_avg).toBeNull()
    expect(rows[1]?.at).toBe(Date.parse('2026-12-14T10:01:00Z'))
  })
})

describe('latest', () => {
  it('skips trailing gaps and answers the last real measurement', () => {
    const points: MetricPoint[] = [
      { at: 'a', values: { cpu_avg: 5 } },
      { at: 'b', values: { cpu_avg: 7 } },
      { at: 'c', values: null },
    ]

    expect(latest(points)?.cpu_avg).toBe(7)
  })

  it('answers null for a series that is all gaps', () => {
    expect(latest([{ at: 'a', values: null }])).toBeNull()
  })
})

describe('memoryPercent', () => {
  it('is null when the total is missing or zero, never a division by zero', () => {
    expect(memoryPercent({ mem_used_mb: 10, mem_total_mb: 0 })).toBeNull()
    expect(memoryPercent({ mem_used_mb: 10 })).toBeNull()
    expect(memoryPercent({ mem_used_mb: 512, mem_total_mb: 1024 })).toBe(50)
  })
})

describe('formatRate', () => {
  it('moves to the next unit at 1024 and keeps a gap as a dash', () => {
    expect(formatRate(1023)).toBe('1023 B/s')
    expect(formatRate(1024)).toBe('1.00 KB/s')
    expect(formatRate(null)).toBe('—')
  })
})

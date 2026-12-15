import { describe, expect, it } from 'vitest'
import type { LiveSample } from '../api/live'
import { append, heatRows, idAfter, KEEP, memoryParts, parseSample } from './samples'

function sample(id: string, cores: number[] = []): LiveSample {
  return {
    id,
    at: 0,
    metrics: {
      cpu_percent_avg: 1,
      cpu_per_core: cores,
      load1: 0,
      memory_used_mb: 0,
      memory_cached_mb: 0,
      memory_total_mb: 0,
      swap_used_mb: 0,
      disk_read_bps: null,
      disk_write_bps: null,
      net_rx_bps: null,
      net_tx_bps: null,
    },
  }
}

describe('stream ids', () => {
  it('compare as numbers, so 10 is later than 9 and a replay after a reconnect adds nothing', () => {
    expect(idAfter('1700000000010-0', '1700000000009-5')).toBe(true)
    expect(idAfter('9-0', '10-0')).toBe(false)
    expect(idAfter('5-1', '5-1')).toBe(false)
    const once = append([], sample('5-0'))
    expect(append(append(once, sample('6-0')), sample('5-0')).map((s) => s.id)).toEqual([
      '5-0',
      '6-0',
    ])
  })

  it('keep only the last window, dropping the oldest first', () => {
    let buffer: LiveSample[] = []
    for (let index = 1; index <= KEEP + 5; index += 1) buffer = append(buffer, sample(`${index}-0`))
    expect(buffer).toHaveLength(KEEP)
    expect(buffer[0]?.id).toBe('6-0')
  })
})

describe('a sample from the wire', () => {
  it('is refused without an id, a time or metrics, and never lets a non-number through', () => {
    expect(parseSample(null, '{"at":"2026-12-15T10:00:00Z","metrics":{}}')).toBeNull()
    expect(parseSample('1-0', '{"metrics":{}}')).toBeNull()
    expect(parseSample('1-0', 'nonsense')).toBeNull()
    const parsed = parseSample(
      '1-0',
      '{"at":"2026-12-15T10:00:00Z","metrics":{"cpu_percent_avg":"12","cpu_per_core":[1,"x",3],"memory_used_mb":5}}',
    )
    expect(parsed?.metrics.cpu_percent_avg).toBeNull()
    expect(parsed?.metrics.cpu_per_core).toEqual([1, 3])
    expect(parsed?.metrics.memory_used_mb).toBe(5)
  })
})

describe('memory parts', () => {
  it('never exceed the total, whatever the machine reports', () => {
    const parts = memoryParts({
      ...sample('1-0').metrics,
      memory_total_mb: 100,
      memory_used_mb: 90,
      memory_cached_mb: 50,
    })
    expect(parts).toEqual({ used: 90, cached: 10, free: 0 })
    expect(memoryParts(sample('1-0').metrics)).toBeNull()
  })
})

describe('the core heatmap', () => {
  it('has one row per core of the widest sample and a gap where a sample lacked the core', () => {
    const rows = heatRows([sample('1-0', [10]), sample('2-0', [20, 30])], 60)
    expect(rows).toEqual([
      { core: 0, cells: [10, 20] },
      { core: 1, cells: [null, 30] },
    ])
  })

  it('shows only the newest columns', () => {
    const rows = heatRows([sample('1-0', [1]), sample('2-0', [2]), sample('3-0', [3])], 2)
    expect(rows[0]?.cells).toEqual([2, 3])
  })
})

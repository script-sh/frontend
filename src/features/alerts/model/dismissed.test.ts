import { describe, expect, it } from 'vitest'
import { episodeKey, readDismissed, visibleAlerts, writeDismissed } from './dismissed'

const first = { rule: { id: 'r' }, machine_id: 'm', since: '2026-12-15T10:00:00Z' }

describe('dismissed alerts', () => {
  it('hides the episode that was cleared but shows the same rule when it fires again later', () => {
    const again = { ...first, since: '2026-12-15T12:00:00Z' }
    expect(visibleAlerts([first, again], [episodeKey(first)])).toEqual([again])
  })

  it('treats a damaged or foreign stored value as nothing cleared', () => {
    expect(readDismissed('w', { getItem: () => '{not json' })).toEqual([])
    expect(readDismissed('w', { getItem: () => '{"a":1}' })).toEqual([])
    expect(readDismissed('w', { getItem: () => '[1,"x"]' })).toEqual(['x'])
  })

  it('keeps only the newest entries so the list cannot grow without bound', () => {
    const saved: string[] = []
    const keys = Array.from({ length: 700 }, (_, i) => `k${i}`)
    writeDismissed('w', keys, { setItem: (_, value) => void saved.push(value) })
    const stored = JSON.parse(saved[0] ?? '[]') as string[]
    expect(stored).toHaveLength(500)
    expect(stored.at(-1)).toBe('k699')
  })
})

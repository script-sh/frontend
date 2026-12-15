import { describe, expect, it } from 'vitest'
import type { MachineSummary } from '@/features/fleet'
import { hexLayout, perRowFor } from './hex'
import { bandOf, groupMachines, intensity, labelKeys, shownValue } from './map-data'

function machine(over: Partial<MachineSummary>): MachineSummary {
  return {
    id: 'm',
    workspace_id: 'w',
    name: 'm',
    labels: {},
    os: null,
    arch: null,
    agent_version: null,
    enrolled_at: '',
    last_seen_at: null,
    online: true,
    revoked_at: null,
    token: null,
    playbooks: [],
    metrics_now: { cpu: 50, memory_percent: 30, disk_max_percent: 90, at: '' },
    ...over,
  }
}

describe('hex layout', () => {
  it('never overlaps two cells and is the same for the same count', () => {
    const grid = hexLayout(23, perRowFor(23), 20)
    const width = Math.sqrt(3) * 20
    for (const a of grid.cells) {
      for (const b of grid.cells) {
        if (a.index < b.index)
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(width - 0.001)
      }
    }
    expect(hexLayout(23, perRowFor(23), 20)).toEqual(grid)
  })

  it('keeps every cell inside its own box, even with a shifted last row', () => {
    const grid = hexLayout(7, 3, 10)
    for (const cell of grid.cells) {
      expect(cell.x + (Math.sqrt(3) * 10) / 2).toBeLessThanOrEqual(grid.width + 0.001)
      expect(cell.y + 10).toBeLessThanOrEqual(grid.height + 0.001)
    }
    expect(hexLayout(0, 1, 10)).toMatchObject({ width: 0, height: 0 })
  })
})

describe('what a machine shows', () => {
  it('shows nothing for an offline machine or one that sent no metrics, never a stale number', () => {
    expect(shownValue(machine({ online: false }), 'cpu')).toBeNull()
    expect(shownValue(machine({ metrics_now: null }), 'cpu')).toBeNull()
    expect(shownValue(machine({}), 'disk')).toBe(90)
  })

  it('bands at 60 and 85 and treats a missing value as none, not as good', () => {
    expect([null, 0, 59.9, 60, 84.9, 85].map(bandOf)).toEqual([
      'none',
      'good',
      'good',
      'warn',
      'warn',
      'bad',
    ])
    expect(intensity(null)).toBe(0)
    expect(intensity(500)).toBe(100)
  })
})

describe('groups', () => {
  const fleet = [
    machine({ id: 'a', labels: { env: 'prod' } }),
    machine({ id: 'b', labels: { env: 'dev' } }),
    machine({ id: 'c', labels: {} }),
    machine({ id: 'd', labels: { env: 'prod' }, revoked_at: '2026-01-01' }),
  ]

  it('group by a label, unlabelled ones last, and leave revoked machines out', () => {
    expect(
      groupMachines(fleet, 'env').map((group) => [group.key, group.machines.map((m) => m.id)]),
    ).toEqual([
      ['dev', ['b']],
      ['prod', ['a']],
      ['', ['c']],
    ])
    expect(groupMachines(fleet, '')[0]?.machines).toHaveLength(3)
    expect(labelKeys(fleet)).toEqual(['env'])
  })
})

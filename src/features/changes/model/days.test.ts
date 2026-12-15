import { describe, expect, it } from 'vitest'
import type { Change } from '../api/changes'
import { calendarCells, groupByDay, intensity } from './days'

function change(id: number, at: string): Change {
  return {
    id,
    machine_id: 'm',
    at,
    since: null,
    kind: 'package_installed',
    subject: 'curl',
    before: null,
    after: null,
    attribution: 'unmanaged',
    job_id: null,
    version_id: null,
    approved_by: null,
    severity: 'info',
  }
}

describe('change days', () => {
  it('groups a newest-first feed by UTC day without reordering it', () => {
    const groups = groupByDay([
      change(4, '2026-12-14T23:59:00Z'),
      change(3, '2026-12-14T00:01:00Z'),
      change(2, '2026-12-13T12:00:00Z'),
    ])

    expect(groups.map((group) => [group.day, group.items.map((item) => item.id)])).toEqual([
      ['2026-12-14', [4, 3]],
      ['2026-12-13', [2]],
    ])
  })

  it('lays the year out in Monday-first weeks that end on today', () => {
    const today = new Date('2026-12-16T09:00:00Z')

    const cells = calendarCells([{ day: '2026-12-16', managed: 2, unmanaged: 1 }], today)
    const last = cells.at(-1)

    expect(last).toMatchObject({ day: '2026-12-16', row: 2, column: 52, managed: 2, unmanaged: 1 })
    expect(cells[0]).toMatchObject({ column: 0, row: 0 })
    expect(cells).toHaveLength(52 * 7 + 3)
    expect(cells.filter((cell) => cell.managed + cell.unmanaged > 0)).toHaveLength(1)
  })

  it('never hides a single change and saturates for a busy day', () => {
    expect([intensity(0), intensity(1), intensity(10), intensity(500)]).toEqual([0, 0.35, 0.6, 1])
  })
})

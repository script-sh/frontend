import { describe, expect, it } from 'vitest'
import { recentWithCurrent } from './playbook-nav-list'

function playbooks(count: number): Array<{ id: string; updated_at: string }> {
  return Array.from({ length: count }, (_, index) => ({
    id: `pb-${index}`,
    updated_at: `2026-11-${String(index + 1).padStart(2, '0')}T00:00:00Z`,
  }))
}

describe('recentWithCurrent', () => {
  it('keeps the five most recently updated, newest first', () => {
    expect(recentWithCurrent(playbooks(8), '/').map((item) => item.id)).toEqual([
      'pb-7',
      'pb-6',
      'pb-5',
      'pb-4',
      'pb-3',
    ])
  })

  it('keeps the open playbook in the list even when it is older than the five', () => {
    const ids = recentWithCurrent(playbooks(8), '/playbooks/pb-0/run').map((item) => item.id)
    expect(ids).toHaveLength(6)
    expect(ids.at(-1)).toBe('pb-0')
  })
})

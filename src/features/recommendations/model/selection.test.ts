import { describe, expect, it } from 'vitest'
import type { Recommendation } from '../api/recommendations'
import { chosenKeys, chosenSaves, groupItems, keyOf } from './selection'

function item(overrides: Partial<Recommendation>): Recommendation {
  return {
    rule: 'autoremove',
    subject: 'spare',
    group: 'cleanup',
    confidence: 'certain',
    evidence: {},
    step: { module: 'package', name: 'spare', state: 'absent' },
    saves_mb: 10,
    dismissed: false,
    computed_at: '2026-12-14T00:00:00Z',
    ...overrides,
  }
}

describe('what a draft may contain', () => {
  it('never carries advice, a dismissed finding or a finding that is not chosen', () => {
    const items = [
      item({}),
      item({ subject: 'old', saves_mb: 5 }),
      item({ rule: 'reboot_pending', subject: 'reboot', step: null }),
      item({ subject: 'held', dismissed: true }),
    ]
    const chosen = new Set(items.map(keyOf))

    expect(chosenKeys(items, chosen).map((key) => key.subject)).toEqual(['spare', 'old'])
    expect(chosenSaves(items, chosen)).toBe(15)
    expect(chosenKeys(items, new Set([keyOf(items[1] as Recommendation)]))).toHaveLength(1)
  })

  it('keeps the groups in the order of urgency and drops the empty ones', () => {
    const groups = groupItems([
      item({ group: 'cleanup' }),
      item({ group: 'security', rule: 'security_update', subject: 'curl' }),
    ])

    expect(groups.map((entry) => entry.group)).toEqual(['security', 'cleanup'])
  })
})

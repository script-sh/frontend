import { describe, expect, it } from 'vitest'
import type { MachinePlaybook } from '../api/fleet'
import { playbookSummary } from './playbook-summary'

function playbook(title: string, current: boolean): MachinePlaybook {
  return {
    playbook_id: title,
    title,
    version_id: `${title}-v`,
    version_number: 1,
    current,
    last_at: '2026-11-08T00:00:00Z',
    via: 'pull',
  }
}

describe('playbookSummary', () => {
  it('shows two, counts the rest, and flags an outdated one even when it is hidden', () => {
    const summary = playbookSummary([
      playbook('a', true),
      playbook('b', true),
      playbook('c', false),
    ])
    expect(summary.shown.map((item) => item.title)).toEqual(['a', 'b'])
    expect(summary.more).toBe(1)
    expect(summary.outdated).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { activityLine } from './activity-line'

const entry = (action: string, details: Record<string, unknown>) => ({
  id: 1,
  action,
  actor: 'owner',
  details,
  created_at: '2026-10-31T12:00:00Z',
})

describe('activityLine', () => {
  it('shows an action this client does not know as it came, rather than a missing key', () => {
    expect(activityLine(entry('approval.granted', {})).key).toBeNull()
  })

  it('names what a policy change added and removed', () => {
    const line = activityLine(
      entry('policy.changed', {
        added: [{ kind: 'module', value: 'raw_shell' }],
        removed: [{ kind: 'package', value: 'nginx' }],
        analysis_gate: 'high',
      }),
    )
    expect(line.values.rules).toBe(' +module:raw_shell −package:nginx')
    expect(line.values.analysis_gate).toBe('high')
  })
})

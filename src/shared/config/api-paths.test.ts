import { describe, expect, it } from 'vitest'
import { apiPaths } from './api-paths'

describe('assistant paths', () => {
  it('encodes the offset of the paging cursor, whose + would otherwise arrive as a space', () => {
    const path = apiPaths.assistantSessions('w', {
      limit: 30,
      before: '2026-11-17T10:00:00+00:00',
    })
    expect(path).toContain('before=2026-11-17T10%3A00%3A00%2B00%3A00')
    expect(path).not.toContain('+00')
  })
})

describe('workspaceMachines', () => {
  it('sends the playbook filter as playbook_id and leaves it out when absent', () => {
    const id = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    expect(apiPaths.workspaceMachines('w', { limit: 50, offset: 0, playbook_id: id })).toContain(
      `playbook_id=${id}`,
    )
    expect(apiPaths.workspaceMachines('w', { limit: 50, offset: 0 })).not.toContain('playbook')
  })
})

describe('fleetSparklines', () => {
  it('repeats machine_ids once per machine, which is how the server reads a list', () => {
    const path = apiPaths.fleetSparklines('w', ['a', 'b'], 'cpu')

    expect(path).toContain('machine_ids=a&machine_ids=b')
    expect(path).toContain('workspace_id=w')
  })
})

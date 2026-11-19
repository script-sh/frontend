import { describe, expect, it } from 'vitest'
import { apiPaths } from './api-paths'

describe('workspaceMachines', () => {
  it('sends the playbook filter as playbook_id and leaves it out when absent', () => {
    const id = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    expect(apiPaths.workspaceMachines('w', { limit: 50, offset: 0, playbook_id: id })).toContain(
      `playbook_id=${id}`,
    )
    expect(apiPaths.workspaceMachines('w', { limit: 50, offset: 0 })).not.toContain('playbook')
  })
})

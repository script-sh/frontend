import { describe, expect, it } from 'vitest'
import { machineTokenRequest } from './machine-token-request'

describe('machineTokenRequest', () => {
  it('sends no playbook list for every playbook, so the server widens it to new ones too', () => {
    expect(machineTokenRequest(' web ', { kind: 'all' }, null)).toEqual({ name: 'web' })
  })

  it('refuses a chosen scope with nothing chosen instead of sending one that opens nothing', () => {
    expect(machineTokenRequest('web', { kind: 'chosen', playbookIds: [] }, null)).toBeNull()
  })

  it('sends the chosen playbooks and the expiry', () => {
    expect(machineTokenRequest('web', { kind: 'chosen', playbookIds: ['a', 'b'] }, 30)).toEqual({
      name: 'web',
      playbook_ids: ['a', 'b'],
      expires_in_days: 30,
    })
  })
})

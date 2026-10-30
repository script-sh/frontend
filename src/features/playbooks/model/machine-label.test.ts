import { describe, expect, it } from 'vitest'
import type { Machine } from '../api/machines'
import { machineLabel } from './machine-label'

const base: Machine = {
  identity: 'ip:203.0.113.0/24',
  kind: 'anonymous',
  address: '203.0.113.0/24',
  username: null,
  token_name: null,
  pulls: 1,
  last_pull: null,
  last_run: null,
  last_seen_at: '2026-10-31T12:00:00Z',
}

describe('machineLabel', () => {
  it('tells a network apart from an address, so a truncated one is never shown as a host', () => {
    expect(machineLabel(base)).toEqual({
      kind: 'anonymous',
      address: '203.0.113.0/24',
      network: true,
    })
    expect(machineLabel({ ...base, address: '203.0.113.9' })).toMatchObject({ network: false })
  })

  it('keeps a member whose account is gone as a member without a name', () => {
    expect(machineLabel({ ...base, kind: 'member', token_name: 'laptop' })).toEqual({
      kind: 'member',
      username: null,
      tokenName: 'laptop',
    })
  })
})

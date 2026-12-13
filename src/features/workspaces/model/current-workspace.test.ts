import { describe, expect, it } from 'vitest'
import type { Workspace } from '../api/workspaces'
import { resolveCurrent, scopeOf } from './current-workspace'

const personal: Workspace = {
  id: 'ws-me',
  kind: 'personal',
  name: 'Personal',
  role: 'owner',
  member_count: 1,
  created_at: '2026-10-30T00:00:00Z',
  organization: null,
}
const team: Workspace = { ...personal, id: 'ws-team', kind: 'team', name: 'Acme' }

describe('the current workspace', () => {
  it('falls back to the personal one when the remembered one is gone', () => {
    expect(resolveCurrent([personal], 'ws-team')).toBe(personal)
    expect(scopeOf([personal], 'ws-team')).toBeNull()
  })

  it('scopes to an organisation by id and to the personal one by omission', () => {
    expect(scopeOf([personal, team], 'ws-team')).toBe('ws-team')
    expect(scopeOf([personal, team], 'ws-me')).toBeNull()
  })

  it('does not depend on the order the server lists them in', () => {
    expect(resolveCurrent([team, personal], 'ws-me')).toBe(personal)
    expect(resolveCurrent([team, personal], null)).toBe(personal)
  })

  it('trusts the remembered id until the list arrives', () => {
    expect(scopeOf(undefined, 'ws-team')).toBe('ws-team')
  })
})

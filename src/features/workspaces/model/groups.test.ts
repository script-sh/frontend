import { describe, expect, it } from 'vitest'
import type { Workspace } from '../api/workspaces'
import { groupWorkspaces } from './groups'

const make = (id: string, name: string, over: Partial<Workspace> = {}): Workspace => ({
  id,
  kind: 'team',
  name,
  role: 'editor',
  member_count: 2,
  created_at: '2026-10-30T00:00:00Z',
  organization: null,
  ...over,
})
const inOrganization = (
  id: string,
  name: string,
  organizationName: string,
  organizationId: string,
) =>
  make(id, name, { organization: { id: organizationId, name: organizationName, role: 'member' } })

describe('groupWorkspaces', () => {
  it('keeps standalone teams out of organisation groups and sorts every level by name', () => {
    const groups = groupWorkspaces([
      make('p', 'Personal', { kind: 'personal' }),
      inOrganization('t2', 'payments', 'Zeta', 'o2'),
      make('s1', 'side project'),
      inOrganization('t1', 'Infra', 'acme', 'o1'),
      inOrganization('t3', 'data', 'acme', 'o1'),
      make('s0', 'Alpha'),
    ])
    expect(groups.personal.map((w) => w.id)).toEqual(['p'])
    expect(groups.teams.map((w) => w.id)).toEqual(['s0', 's1'])
    expect(groups.organizations.map((g) => g.name)).toEqual(['acme', 'Zeta'])
    expect(groups.organizations[0]?.teams.map((w) => w.id)).toEqual(['t3', 't1'])
  })

  it('groups teams by organisation id, not by name', () => {
    const groups = groupWorkspaces([
      inOrganization('a', 'One', 'Acme', 'o1'),
      inOrganization('b', 'Two', 'Acme', 'o2'),
    ])
    expect(groups.organizations).toHaveLength(2)
  })
})

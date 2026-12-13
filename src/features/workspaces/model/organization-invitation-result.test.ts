import { describe, expect, it } from 'vitest'
import type { OrganizationInvitationResult, Workspace } from '../api/workspaces'
import { invitationLanding } from './organization-invitation-result'

const organization = {
  id: 'o1',
  name: 'Acme',
  role: 'member',
  member_count: 3,
  team_count: 2,
  created_at: '2026-10-30T00:00:00Z',
} as const

const result = (team_id: string | null, team_granted: boolean): OrganizationInvitationResult => ({
  organization,
  team_id,
  team_granted,
})

const team = (id: string, organizationId: string | null): Workspace => ({
  id,
  kind: 'team',
  name: id,
  role: 'editor',
  member_count: 2,
  created_at: '2026-10-30T00:00:00Z',
  organization:
    organizationId === null ? null : { id: organizationId, name: 'Acme', role: 'member' },
})

describe('invitationLanding', () => {
  it('opens the named team only when it was granted', () => {
    expect(invitationLanding(result('t1', true), [])).toEqual({ kind: 'team', workspaceId: 't1' })
  })

  it('falls back to a team of the same organisation when the named one was not granted', () => {
    const landing = invitationLanding(result('t1', false), [
      team('x', null),
      team('t9', 'o2'),
      team('t2', 'o1'),
    ])
    expect(landing).toEqual({ kind: 'organization-team', workspaceId: 't2' })
  })

  it('goes home when the person is in no team of the organisation', () => {
    expect(invitationLanding(result(null, false), [team('t9', 'o2')])).toEqual({ kind: 'home' })
  })
})

import { describe, expect, it } from 'vitest'
import type { OrganizationMember } from '../api/workspaces'
import { pickableMembers } from './org-member-picker'

const person = (user_id: number, username: string | null, email: string | null = null) =>
  ({
    user_id,
    username,
    email,
    role: 'member',
    team_ids: [],
    joined_at: '2026-10-30T00:00:00Z',
  }) satisfies OrganizationMember

describe('pickableMembers', () => {
  const people = [person(3, 'carol'), person(1, 'Alice', 'a@acme.io'), person(2, 'bob')]

  it('leaves out people already in the team, whatever the search says', () => {
    expect(pickableMembers(people, [{ user_id: 1 }], '').map((m) => m.user_id)).toEqual([2, 3])
    expect(pickableMembers(people, [{ user_id: 1 }], 'alice')).toEqual([])
  })

  it('searches name and email without regard to case, and ignores surrounding spaces', () => {
    expect(pickableMembers(people, [], '  ALI ').map((m) => m.user_id)).toEqual([1])
    expect(pickableMembers(people, [], 'acme.io').map((m) => m.user_id)).toEqual([1])
  })

  it('still lists a person with neither a name nor an address', () => {
    expect(pickableMembers([person(9, null)], [], '')).toHaveLength(1)
  })
})

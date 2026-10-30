import { describe, expect, it } from 'vitest'
import { allows, grantableRoles, invitableRoles } from './roles'

describe('what a role may hand out', () => {
  it.each([
    ['owner', ['owner', 'admin', 'editor', 'viewer']],
    ['admin', ['editor', 'viewer']],
    ['editor', ['viewer']],
    ['viewer', []],
  ] as const)('%s grants only below itself, except an owner', (role, expected) => {
    expect(grantableRoles(role)).toEqual(expected)
  })

  it('never offers owner in an invitation, which the server refuses', () => {
    expect(invitableRoles('owner')).toEqual(['admin', 'editor', 'viewer'])
  })

  it('treats an unknown role as holding nothing', () => {
    expect(allows(null, 'view')).toBe(false)
  })
})

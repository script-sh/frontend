import { describe, expect, it } from 'vitest'
import { workspaceTabs } from './workspace-settings'

describe('workspaceTabs', () => {
  it.each([
    ['viewer', ['members']],
    ['editor', ['members']],
  ] as const)('shows a %s only the members tab, the one it can use', (role, tabs) => {
    expect(workspaceTabs(role, 'team')).toEqual(tabs)
  })

  it('shows an admin every tab, members first because it is the default', () => {
    expect(workspaceTabs('admin', 'team')).toEqual([
      'members',
      'machines',
      'policy',
      'alerts',
      'notifications',
      'ai',
    ])
  })

  it('gives a personal workspace the AI page, which holds the agents, and its alerts', () => {
    expect(workspaceTabs('owner', 'personal')).toEqual(['ai', 'alerts'])
  })
})

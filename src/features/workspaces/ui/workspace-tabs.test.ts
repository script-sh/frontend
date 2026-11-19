import { describe, expect, it } from 'vitest'
import { workspaceTabs } from './workspace-settings'

describe('workspaceTabs', () => {
  it.each([
    ['viewer', ['members']],
    ['editor', ['members']],
  ] as const)('shows a %s only the members tab, the one it can use', (role, tabs) => {
    expect(workspaceTabs(role, 'organization')).toEqual(tabs)
  })

  it('shows an admin every tab, members first because it is the default', () => {
    expect(workspaceTabs('admin', 'organization')).toEqual([
      'members',
      'general',
      'machines',
      'operators',
      'policy',
      'notifications',
      'ai',
      'activity',
    ])
  })

  it('gives a personal workspace only Operators and AI, with Operators first as the default', () => {
    expect(workspaceTabs('owner', 'personal')).toEqual(['operators', 'ai'])
  })
})

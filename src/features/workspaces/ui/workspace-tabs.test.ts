import { describe, expect, it } from 'vitest'
import { workspaceTabs } from './workspace-settings'

describe('workspaceTabs', () => {
  it.each([
    ['viewer', ['members']],
    ['editor', ['members']],
  ] as const)('shows a %s only the members tab, the one it can use', (role, tabs) => {
    expect(workspaceTabs(role)).toEqual(tabs)
  })

  it('shows an admin every tab, members first because it is the default', () => {
    expect(workspaceTabs('admin')).toEqual([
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
})

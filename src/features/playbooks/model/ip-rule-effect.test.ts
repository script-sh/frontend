import { describe, expect, it } from 'vitest'
import { refusedToEveryone, ruleEffect } from './ip-rule-effect'

describe('what an IP rule does right now', () => {
  it('blocks with a deny rule whatever the visibility', () => {
    expect(ruleEffect({ mode: 'deny' }, 'public')).toBe('blocks')
    expect(ruleEffect({ mode: 'deny' }, 'private')).toBe('blocks')
  })

  it('shows an allow rule on a public playbook as inactive, not as opening anything', () => {
    expect(ruleEffect({ mode: 'allow' }, 'public')).toBe('inactive')
    expect(ruleEffect({ mode: 'allow' }, 'private')).toBe('opens')
  })

  it('warns that a private playbook with only deny rules is refused to everyone', () => {
    expect(refusedToEveryone([{ mode: 'deny' }], 'private')).toBe(true)
    expect(refusedToEveryone([{ mode: 'allow' }], 'private')).toBe(false)
    expect(refusedToEveryone([], 'public')).toBe(false)
  })
})

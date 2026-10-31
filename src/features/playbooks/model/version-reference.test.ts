import { describe, expect, it } from 'vitest'
import { parseVersionReference } from './version-reference'

const VERSION = '7f5f00ec-9f30-4b9d-8e09-042a48478fc4'
const PLAYBOOK = '01a18d90-9140-70f5-b964-674db0b105c6'

describe('parseVersionReference', () => {
  it.each([
    [`  ${VERSION.toUpperCase()}  `, VERSION],
    [`https://api.script.sh/pull/${VERSION}`, VERSION],
    [`https://api.script.sh/pull/${VERSION}/signature`, VERSION],
    [`https://app.script.sh/playbooks/${PLAYBOOK}/versions/${VERSION}?tab=steps`, VERSION],
    [`curl -fsSL https://api.script.sh/pull/${VERSION} | bash`, VERSION],
  ])('reads the version out of %s', (raw, expected) => {
    expect(parseVersionReference(raw)).toBe(expected)
  })

  it.each([
    [`https://app.script.sh/playbooks/${PLAYBOOK}`],
    [`https://api.script.sh/pull/${PLAYBOOK.slice(0, 8)}`],
    [`https://api.script.sh/pull/${VERSION}x`],
  ])('refuses %s rather than fork the wrong thing', (raw) => {
    expect(parseVersionReference(raw)).toBeNull()
  })
})

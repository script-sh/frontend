import { describe, expect, it } from 'vitest'
import { curlCommand, runCommand } from './pull-url'

const PUBLIC = { visibility: 'public', latestLinkEnabled: true } as const
const PLAIN = { sudo: false, variables: [] } as const

describe('runCommand', () => {
  it.each([
    [{ check: false, sudo: false }, 'scriptsh run Ab3dE5gH'],
    [{ check: true, sudo: false }, 'scriptsh run Ab3dE5gH --check'],
    [{ check: false, sudo: true }, 'scriptsh run Ab3dE5gH --sudo'],
    [{ check: true, sudo: true }, 'scriptsh run Ab3dE5gH --check --sudo'],
  ])('maps %o to exactly its flags', (flags, expected) => {
    expect(runCommand({ kind: 'pinned', versionId: 'v-uuid', shortId: 'Ab3dE5gH' }, flags)).toBe(
      expected,
    )
  })
})

describe('a response without short_id', () => {
  it('runs the uuid of the version, or of the playbook for the latest one', () => {
    const flags = { check: false, sudo: false }

    expect(runCommand({ kind: 'pinned', versionId: 'v-uuid' }, flags)).toBe('scriptsh run v-uuid')
    expect(runCommand({ kind: 'latest', playbookId: 'pb-uuid' }, flags)).toBe(
      'scriptsh run pb-uuid',
    )
  })

  it('fetches the uuid from /pull, because /r answers 404 to a uuid', () => {
    expect(curlCommand({ kind: 'pinned', versionId: 'v-uuid' }, PUBLIC, PLAIN)).toBe(
      'curl -fsSL http://localhost:8000/pull/v-uuid | bash',
    )
    expect(
      curlCommand({ kind: 'pinned', versionId: 'v-uuid', shortId: 'Ab3dE5gH' }, PUBLIC, PLAIN),
    ).toBe('curl -fsSL http://localhost:8000/r/Ab3dE5gH | bash')
  })
})

import { describe, expect, it } from 'vitest'
import type { StepContextJson, StepPayloadJson, StepResponse } from '../api/types'
import { diffContext, diffParts, diffSteps } from './version-diff'

function step(hash: string, context: StepContextJson = {}): StepResponse {
  return {
    index: 0,
    hash_id: hash,
    payload: { module: 'package', name: hash, state: 'present' },
    context,
  }
}

function shape(base: StepResponse[], head: StepResponse[]): string[] {
  return diffSteps(base, head).map((change) => `${change.kind[0]}${change.step.hash_id}`)
}

describe('diffSteps', () => {
  it('keeps what both share and marks only the inserted and the dropped', () => {
    expect(shape([step('a'), step('b'), step('c')], [step('a'), step('x'), step('c')])).toEqual([
      'ka',
      'rb',
      'ax',
      'kc',
    ])
  })

  it('treats one stored action under a different context as a different step', () => {
    const changes = diffSteps([step('a', { cwd: '/srv' })], [step('a', { cwd: '/opt' })])

    expect(changes.map((change) => change.kind)).toEqual(['removed', 'added'])
  })

  it('does not care about key order inside a context', () => {
    const changes = diffSteps(
      [step('a', { env: { A: '1', B: '2' }, cwd: '/x' })],
      [step('a', { cwd: '/x', env: { B: '2', A: '1' } })],
    )

    expect(changes.map((change) => change.kind)).toEqual(['kept'])
  })

  it('shows a move as one removal and one addition, keeping the longest common run', () => {
    expect(shape([step('a'), step('b'), step('c')], [step('b'), step('c'), step('a')])).toEqual([
      'ra',
      'kb',
      'kc',
      'aa',
    ])
  })

  it('counts a repeated step once per occurrence', () => {
    expect(shape([step('a')], [step('a'), step('a')])).toEqual(['ka', 'aa'])
  })
})

describe('diffContext', () => {
  it('reports added, removed and changed keys and nothing else', () => {
    expect(
      diffContext({ cwd: '/a', umask: '022' }, { cwd: '/b', env: { X: '1' }, umask: '022' }),
    ).toEqual([
      { key: 'cwd', before: '"/a"', after: '"/b"' },
      { key: 'env', before: null, after: '{"X":"1"}' },
    ])
  })
})

function stored(payload: StepPayloadJson): StepResponse {
  return { index: 0, hash_id: JSON.stringify(payload), payload, context: {} }
}

function changesBetween(base: StepPayloadJson[], head: StepPayloadJson[]) {
  return diffParts(
    { steps: base.map(stored), targets: [], context: {} },
    { steps: head.map(stored), targets: [], context: {} },
  )
}

describe('diffParts pairing', () => {
  it('pairs a removal and an addition of the same module and identity into one changed step', () => {
    const diff = changesBetween(
      [{ module: 'directory', path: '/srv/app', state: 'present', mode: '0755' }],
      [{ module: 'directory', path: '/srv/app', state: 'present', mode: '0750', owner: 'app' }],
    )

    expect(diff.steps).toMatchObject([
      {
        kind: 'changed',
        fields: [
          { field: 'mode', before: '0755', after: '0750' },
          { field: 'owner', before: null, after: 'app' },
        ],
      },
    ])
    expect([diff.changed, diff.added, diff.removed]).toEqual([1, 0, 0])
  })

  it('never pairs across modules, across identities, or when the identity is ambiguous', () => {
    const diff = changesBetween(
      [
        { module: 'directory', path: '/data', state: 'present' },
        { module: 'package', name: 'nginx', state: 'present' },
        { module: 'line_in_file', path: '/etc/ssh/sshd_config', line: 'A yes', state: 'present' },
        { module: 'line_in_file', path: '/etc/ssh/sshd_config', line: 'B yes', state: 'present' },
        { module: 'command', argv: ['systemctl', 'reload', 'ssh'] },
      ],
      [
        { module: 'file', path: '/data', content: '', state: 'present', mode: '0644' },
        { module: 'package', name: 'caddy', state: 'present' },
        { module: 'line_in_file', path: '/etc/ssh/sshd_config', line: 'A no', state: 'present' },
        { module: 'command', argv: ['systemctl', 'restart', 'ssh'] },
      ],
    )

    expect(diff.changed).toBe(0)
    expect([diff.added, diff.removed]).toEqual([4, 5])
  })
})

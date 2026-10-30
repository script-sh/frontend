import { describe, expect, it } from 'vitest'
import type { StepContextJson, StepResponse } from '../api/types'
import { diffContext, diffSteps } from './version-diff'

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

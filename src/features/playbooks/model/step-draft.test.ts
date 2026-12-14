import { describe, expect, it } from 'vitest'
import { moveStep, newArgvDraft, newStepDraft, removeArgv, type StepDraft } from './step-draft'
import { toPayloadJson } from './step-serialise'

function labelled(label: string): StepDraft {
  return {
    ...newStepDraft('package'),
    payload: { module: 'package', name: label, state: 'present', version: '' },
    context: { cwd: `/${label}` },
    hashId: `hash-${label}`,
  }
}

describe('moveStep', () => {
  it.each([
    [0, 2, ['b', 'c', 'a']],
    [2, 0, ['c', 'a', 'b']],
    [1, 2, ['a', 'c', 'b']],
  ])('moves %i to %i', (from, to, expected) => {
    const steps = [labelled('a'), labelled('b'), labelled('c')]
    const moved = moveStep(steps, from, to)

    expect(moved.map((step) => step.payload.module === 'package' && step.payload.name)).toEqual(
      expected,
    )
    const carried = moved[to]
    const original = steps[from]
    expect(carried).toBe(original)
  })
})

describe('removeArgv', () => {
  it('removes by key, leaving the other arguments with their own identity and values', () => {
    const first = newArgvDraft('one')
    const middle = newArgvDraft('two')
    const last = newArgvDraft('three')

    const reduced = removeArgv({ module: 'command', argv: [first, middle, last] }, middle.key)

    expect(reduced.argv).toEqual([first, last])
    expect(toPayloadJson(reduced)).toEqual({ module: 'command', argv: ['one', 'three'] })
  })
})

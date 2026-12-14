import { beforeEach, describe, expect, it } from 'vitest'
import type { StepResponse } from '../api/types'
import { readDraft, writeDraft } from './draft-storage'
import { newArgvDraft, type StepDraft } from './step-draft'
import { fromStepResponse, toStepRequest } from './step-serialise'

const AWKWARD_SCRIPT = '   set -e\n\n\tcd /srv/cafe\u0301\n'

function rawShellStep(script: string): StepDraft {
  return { key: 'k', payload: { module: 'raw_shell', script }, context: null, hashId: null }
}

function bytesOf(value: unknown): string {
  return [...new TextEncoder().encode(JSON.stringify(value))].join(',')
}

describe('toStepRequest', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('carries a script through the draft, localStorage and back without altering one byte', () => {
    const typed = rawShellStep(AWKWARD_SCRIPT)

    writeDraft(
      {
        schema: 1,
        playbookId: 'round-trip',
        baseVersionNumber: 1,
        savedAt: 0,
        title: null,
        targets: ['ubuntu'],
        steps: [{ payload: typed.payload, context: null, hashId: null }],
      },
      'active',
    )

    const restored = readDraft('round-trip', 'active')?.steps ?? []
    const sent = restored.map((step) =>
      toStepRequest({
        key: 'k2',
        payload: step.payload,
        context: step.context,
        hashId: step.hashId,
      }),
    )

    expect(bytesOf(sent)).toBe(bytesOf([toStepRequest(typed)]))
    expect(bytesOf(sent)).toBe(
      bytesOf([{ payload: { module: 'raw_shell', script: AWKWARD_SCRIPT } }]),
    )
  })

  it.each([
    [
      { module: 'directory' as const, path: '/a', state: 'present' as const, mode: '', owner: '' },
      { module: 'directory', path: '/a', state: 'present' },
    ],
    [
      {
        module: 'directory' as const,
        path: '/a',
        state: 'present' as const,
        mode: '0700',
        owner: 'app',
      },
      { module: 'directory', path: '/a', state: 'present', mode: '0700', owner: 'app' },
    ],
    [
      { module: 'command' as const, argv: [newArgvDraft('foo'), newArgvDraft('')] },
      { module: 'command', argv: ['foo', ''] },
    ],
    [
      { module: 'package' as const, name: 'nginx', state: 'present' as const, version: '' },
      { module: 'package', name: 'nginx', state: 'present' },
    ],
  ])('omits what is empty and flattens argv in order', (payload, expected) => {
    expect(toStepRequest({ key: 'k', payload, context: null, hashId: null })).toEqual({
      payload: expected,
    })
  })
})

describe('fromStepResponse', () => {
  it('reads a materialised directory payload back into editable strings', () => {
    const response: StepResponse = {
      index: 0,
      hash_id: 'abc',
      payload: { module: 'directory', path: '/a', state: 'present', mode: '0755' },
      context: {},
    }

    expect(fromStepResponse(response).payload).toEqual({
      module: 'directory',
      path: '/a',
      state: 'present',
      mode: '0755',
      owner: '',
    })
  })
})

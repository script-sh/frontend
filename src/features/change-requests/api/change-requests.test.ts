import { describe, expect, it, vi } from 'vitest'
import { diffParts } from '@/features/playbooks'
import { apiJson } from '@/shared/lib/http/client'
import { decideChangeRequest, fromWire } from './change-requests'

vi.mock('@/shared/lib/http/client', () => ({ apiJson: vi.fn() }))

function wire(base: object[], proposed: object[]) {
  return fromWire({
    base_targets: ['ubuntu'],
    base_context: null,
    context: null,
    targets: ['ubuntu'],
    base_steps: base,
    proposed_steps: proposed,
  } as unknown as Parameters<typeof fromWire>[0])
}

const nginx = { index: 0, hash_id: 'h-nginx', payload: { module: 'package', name: 'nginx' } }

describe('a change request diff on the stored canonical shape', () => {
  it('keeps a step the agent left alone, null and empty contexts alike', () => {
    const detail = wire([{ ...nginx, context: null }], [{ ...nginx, context: null }])
    const diff = diffParts(
      { steps: detail.baseSteps ?? [], targets: ['ubuntu'], context: detail.baseContext },
      { steps: detail.proposedSteps, targets: ['ubuntu'], context: detail.baseContext },
    )
    expect(diff.steps.map((change) => change.kind)).toEqual(['kept'])
  })

  it('does not keep a step whose context alone changed', () => {
    const detail = wire([{ ...nginx, context: null }], [{ ...nginx, context: { cwd: '/srv' } }])
    const diff = diffParts(
      { steps: detail.baseSteps ?? [], targets: ['ubuntu'], context: {} },
      { steps: detail.proposedSteps, targets: ['ubuntu'], context: {} },
    )
    expect(diff.steps.map((change) => change.kind).sort()).toEqual(['added', 'removed'])
  })
})

describe('a decision', () => {
  it('sends the typed phrase with an approval and never with a rejection', async () => {
    vi.mocked(apiJson).mockResolvedValue({ base_steps: null, proposed_steps: [] })
    await decideChangeRequest('cr-1', 'approve', '', '7 machines')
    await decideChangeRequest('cr-1', 'reject', 'no', '7 machines')
    const bodies = vi.mocked(apiJson).mock.calls.map(([request]) => request.body)
    expect(bodies).toEqual([{ confirm: '7 machines' }, { reason: 'no' }])
  })
})

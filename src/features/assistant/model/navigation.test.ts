import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RawPart } from '../api/assistant'
import { type ChatParts, EMPTY_PARTS, mergeParts } from './chat-parts'
import { executeLive, type LiveDeps, shouldExecute } from './navigation'
import { person, rawPart } from './part-fixtures'
import { forgetChat, markCreatedHere, markOwnSeq } from './store'

const CHAT = 'chat-1'
const WORKSPACE = '22222222-2222-4222-8222-222222222222'
const FOREIGN = '55555555-5555-4555-8555-555555555555'
const ID = '33333333-3333-4333-8333-333333333333'

const navigate = (
  seq: number,
  answersSeq: number | null,
  body: Record<string, unknown> = { destination: 'playbook', params: { playbook_id: ID } },
): RawPart =>
  rawPart({
    seq,
    kind: 'navigate',
    body: { schema: 1, label: 'Open', auto: true, ...body },
    answers_seq: answersSeq,
  })

function held(history: RawPart[], stream: RawPart[]): ChatParts {
  return mergeParts(mergeParts(EMPTY_PARTS, history, 'history'), stream, 'stream')
}

function run(parts: ChatParts, overrides: Partial<LiveDeps> = {}, members = [WORKSPACE]) {
  const deps = {
    currentWorkspaceId: WORKSPACE,
    switchWorkspace: vi.fn(),
    reveal: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
    spotlight: vi.fn(),
    ...overrides,
  }
  executeLive(CHAT, parts.parts, WORKSPACE, members, deps)
  return deps
}

afterEach(() => forgetChat(CHAT))

describe('live navigation', () => {
  it('moves the browser for a live part that answers the newest own message', () => {
    markOwnSeq(CHAT, 1)
    const deps = run(held([person(1)], [navigate(3, 1)]))
    expect(deps.push).toHaveBeenCalledExactlyOnceWith(`/playbooks/${ID}`)
  })

  it('spotlights a focus of that page after moving, and drops one the page does not have', () => {
    markOwnSeq(CHAT, 1)
    const machine = { destination: 'machine', params: { machine_id: ID } }
    const deps = run(
      held(
        [person(1)],
        [
          navigate(3, 1, { ...machine, focus: 'system' }),
          navigate(4, 1, { ...machine, focus: 'danger_zone' }),
        ],
      ),
    )
    expect(deps.push).toHaveBeenCalledOnce()
    expect(deps.replace).toHaveBeenCalledOnce()
    expect(deps.spotlight).toHaveBeenCalledExactlyOnceWith('system', `/fleet/${ID}`)
  })

  it('never moves for a part the server marked not to run itself, even answering the newest own message', () => {
    markOwnSeq(CHAT, 1)
    const page = { destination: 'playbook', params: { playbook_id: ID } }
    const deps = run(held([person(1)], [navigate(3, 1, { ...page, auto: false })]))
    expect(deps.push).not.toHaveBeenCalled()
    expect(deps.replace).not.toHaveBeenCalled()
    expect(deps.reveal).not.toHaveBeenCalled()
  })

  it('never moves to a settings page, even when a part claims it may', () => {
    markOwnSeq(CHAT, 1)
    for (const body of [
      { destination: 'account_settings', params: {} },
      { destination: 'workspace_settings', params: { tab: 'policy' } },
      { destination: 'operator', params: { operator_id: ID } },
      { destination: 'playbook', params: { playbook_id: ID, tab: 'settings' } },
    ]) {
      const deps = run(held([person(1)], [navigate(3, 1, body)]))
      expect(deps.push, JSON.stringify(body)).not.toHaveBeenCalled()
      forgetChat(CHAT)
      markOwnSeq(CHAT, 1)
    }
  })

  it('never moves for a part read back from history', () => {
    markOwnSeq(CHAT, 1)
    const deps = run(held([person(1), navigate(3, 1)], []))
    expect(deps.push).not.toHaveBeenCalled()
    expect(deps.reveal).not.toHaveBeenCalled()
  })

  it('never moves for a turn that had not read the newest message, nor without answers_seq', () => {
    markOwnSeq(CHAT, 1)
    markOwnSeq(CHAT, 4)
    const older = run(held([person(1), person(4)], [navigate(5, 1)]))
    expect(older.push).not.toHaveBeenCalled()
    const unknown = run(held([person(1), person(4)], [navigate(6, null)]))
    expect(unknown.push).not.toHaveBeenCalled()
    const current = run(held([person(1), person(4)], [navigate(7, 4)]))
    expect(current.push).toHaveBeenCalledOnce()
  })

  it('never moves when the newest message is not this tab’s own', () => {
    markOwnSeq(CHAT, 1)
    const deps = run(held([person(1), person(2)], [navigate(4, 2)]))
    expect(deps.push).not.toHaveBeenCalled()
  })

  it('moves for the first turn of a chat created here, but not once a second person message exists', () => {
    markCreatedHere(CHAT)
    const first = run(held([], [person(1), navigate(3, 1)]))
    expect(first.push).toHaveBeenCalledOnce()
    forgetChat(CHAT)
    markCreatedHere(CHAT)
    const second = run(held([], [person(1), person(2), navigate(4, 2)]))
    expect(second.push).not.toHaveBeenCalled()
  })

  it('runs a part once even when the effect runs again', () => {
    markOwnSeq(CHAT, 1)
    const parts = held([person(1)], [navigate(3, 1)])
    const first = run(parts)
    const again = run(parts)
    expect(first.push).toHaveBeenCalledOnce()
    expect(again.push).not.toHaveBeenCalled()
    expect(again.replace).not.toHaveBeenCalled()
  })

  it('pushes the first navigation of a message and replaces the later ones', () => {
    markOwnSeq(CHAT, 1)
    const first = run(held([person(1)], [navigate(3, 1)]))
    const later = run(
      held([person(1)], [navigate(3, 1), navigate(5, 1, { destination: 'fleet', params: {} })]),
    )
    expect(first.push).toHaveBeenCalledExactlyOnceWith(`/playbooks/${ID}`)
    expect(later.replace).toHaveBeenCalledExactlyOnceWith('/fleet')
    expect(later.push).not.toHaveBeenCalled()
  })

  it('pushes and then replaces within one batch of parts, in order', () => {
    markOwnSeq(CHAT, 1)
    const calls: string[] = []
    const parts = held(
      [person(1)],
      [navigate(3, 1), navigate(4, 1, { destination: 'fleet', params: {} })],
    )
    run(parts, {
      push: (href) => calls.push(`push ${href}`),
      replace: (href) => calls.push(`replace ${href}`),
    })
    expect(calls).toEqual([`push /playbooks/${ID}`, 'replace /fleet'])
  })

  it('starts the first navigation of the next message with a push again', () => {
    markOwnSeq(CHAT, 1)
    run(held([person(1)], [navigate(3, 1)]))
    markOwnSeq(CHAT, 4)
    const next = run(held([person(1), person(4)], [navigate(6, 4)]))
    expect(next.push).toHaveBeenCalledOnce()
    expect(next.replace).not.toHaveBeenCalled()
  })

  it('switches to the chat’s workspace before it moves, and only when it differs', () => {
    markOwnSeq(CHAT, 1)
    const order: string[] = []
    run(
      held([person(1)], [navigate(3, 1)]),
      {
        currentWorkspaceId: FOREIGN,
        switchWorkspace: () => order.push('switch'),
        push: () => order.push('push'),
      },
      [WORKSPACE, FOREIGN],
    )
    expect(order).toEqual(['switch', 'push'])
    forgetChat(CHAT)
    markOwnSeq(CHAT, 1)
    const batch = run(
      held([person(1)], [navigate(3, 1), navigate(4, 1, { destination: 'fleet', params: {} })]),
      { currentWorkspaceId: FOREIGN },
      [WORKSPACE, FOREIGN],
    )
    expect(batch.switchWorkspace).toHaveBeenCalledTimes(1)
    forgetChat(CHAT)
    markOwnSeq(CHAT, 1)
    forgetChat(CHAT)
    markOwnSeq(CHAT, 1)
    const same = run(held([person(1)], [navigate(3, 1)]))
    expect(same.switchWorkspace).not.toHaveBeenCalled()
  })

  it('stays put when the chat belongs to a workspace the person is not in', () => {
    markOwnSeq(CHAT, 1)
    const deps = run(held([person(1)], [navigate(3, 1)]), {}, [FOREIGN])
    expect(deps.push).not.toHaveBeenCalled()
    expect(deps.switchWorkspace).not.toHaveBeenCalled()
  })

  it('stays put for a destination or params the allow-list refuses', () => {
    markOwnSeq(CHAT, 1)
    for (const body of [
      { destination: 'https://evil.example', params: {} },
      { destination: 'playbook', params: { playbook_id: '../x' } },
      { destination: 'playbook', params: { playbook_id: ID, extra: 'y' } },
      { destination: 'playbook', params: {} },
    ]) {
      const deps = run(held([person(1)], [navigate(3, 1, body)]))
      expect(deps.push, JSON.stringify(body)).not.toHaveBeenCalled()
    }
  })
})

describe('shouldExecute', () => {
  it('refuses a part whose destination does not resolve, on its own', () => {
    const parts = held([person(1)], [navigate(3, 1, { destination: 'playbook', params: {} })])
    const part = parts.parts[1]
    if (part === undefined || part.kind !== 'navigate') throw new Error('fixture')
    const facts = {
      parts: parts.parts,
      ownSeqs: new Set([1]),
      createdHere: false,
      executedSeqs: new Set<number>(),
      chatWorkspaceId: WORKSPACE,
      memberWorkspaceIds: [WORKSPACE],
    }
    expect(shouldExecute(part, facts)).toBe(false)
  })

  it('refuses a replayed part by its seq alone, and decides without recording anything', () => {
    markOwnSeq(CHAT, 1)
    const parts = held([person(1)], [navigate(3, 1)])
    const part = parts.parts[1]
    if (part === undefined || part.kind !== 'navigate') throw new Error('fixture')
    const facts = {
      parts: parts.parts,
      ownSeqs: new Set([1]),
      createdHere: false,
      executedSeqs: new Set<number>(),
      chatWorkspaceId: WORKSPACE,
      memberWorkspaceIds: [WORKSPACE],
    }
    expect(shouldExecute(part, facts)).toBe(true)
    expect(facts.executedSeqs.size).toBe(0)
    expect(shouldExecute(part, { ...facts, executedSeqs: new Set([3]) })).toBe(false)
  })
})

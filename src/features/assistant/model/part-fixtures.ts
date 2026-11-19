import type { RawPart, Session } from '../api/assistant'

type Overrides = Partial<RawPart> & { seq: number }

export function rawPart(overrides: Overrides): RawPart {
  return {
    turn_id: null,
    role: 'assistant',
    agent: 'supervisor',
    kind: 'text',
    body: { schema: 1, text: 'hi' },
    created_at: '2026-11-17T10:00:00+00:00',
    answers_seq: null,
    ...overrides,
  }
}

export const person = (seq: number): RawPart =>
  rawPart({ seq, role: 'person', agent: null, body: { schema: 1, text: `m${seq}` } })

export const done = (seq: number, answersSeq: number | null): RawPart =>
  rawPart({ seq, kind: 'done', body: { schema: 1 }, answers_seq: answersSeq })

export const tool = (seq: number, answersSeq: number | null): RawPart =>
  rawPart({
    seq,
    kind: 'tool',
    body: { schema: 1, capability: 'list_machines', input: {}, outcome: 'ok' },
    answers_seq: answersSeq,
  })

export const paused = (seq: number, answersSeq: number | null, reason = 'session_cap'): RawPart =>
  rawPart({ seq, kind: 'paused', body: { schema: 1, reason }, answers_seq: answersSeq })

export function session(overrides: Partial<Session> = {}): Session {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    workspace_id: '22222222-2222-4222-8222-222222222222',
    title: 'chat',
    state: 'active',
    pause_reason: null,
    spent_usd: '0',
    created_at: '2026-11-17T10:00:00+00:00',
    last_activity_at: '2026-11-17T10:00:00+00:00',
    ...overrides,
  }
}

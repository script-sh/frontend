import { describe, expect, it } from 'vitest'
import { EMPTY_PARTS, mergeOptimistic, mergeParts, parsePart } from './chat-parts'
import { person, rawPart, tool } from './part-fixtures'

describe('mergeParts', () => {
  it('keeps each seq once, in order, across overlapping history and stream', () => {
    const history = mergeParts(EMPTY_PARTS, [person(1), tool(2, 1), tool(3, 1)], 'history')
    const streamed = mergeParts(history, [tool(3, 1), tool(4, 1)], 'stream')
    expect(streamed.parts.map((part) => part.seq)).toEqual([1, 2, 3, 4])
    expect(streamed.parts.find((part) => part.seq === 3)?.via).toBe('history')
    expect(streamed.cursor).toBe(4)
  })

  it('leaves the cursor at the last server part when an optimistic part runs ahead', () => {
    const server = mergeParts(EMPTY_PARTS, [person(1), tool(2, 1)], 'history')
    const ahead = mergeOptimistic(server, 5, 'later', null)
    expect(ahead.parts.map((part) => part.seq)).toEqual([1, 2, 5])
    expect(ahead.cursor).toBe(2)
    const arrived = mergeParts(ahead, [tool(3, 1), tool(4, 1), person(5)], 'stream')
    expect(arrived.parts.map((part) => part.seq)).toEqual([1, 2, 3, 4, 5])
    expect(arrived.parts.find((part) => part.seq === 5)?.optimistic).toBe(false)
    expect(arrived.cursor).toBe(5)
  })

  it('reads a missing answers_seq as null', () => {
    const { answers_seq: _omitted, ...withoutField } = tool(2, 1)
    const merged = mergeParts(EMPTY_PARTS, [withoutField], 'stream')
    expect(merged.parts[0]?.answersSeq).toBeNull()
  })
})

describe('parsePart', () => {
  it('turns a malformed or forged part into an unknown one instead of throwing', () => {
    expect(parsePart(rawPart({ seq: 1, kind: 'tool', body: { schema: 1 } })).kind).toBe('unknown')
    expect(parsePart(rawPart({ seq: 2, kind: 'wat', body: { schema: 1 } })).kind).toBe('unknown')
    expect(parsePart(rawPart({ seq: 3, kind: 'text', body: { schema: 2, text: 'x' } })).kind).toBe(
      'unknown',
    )
    expect(
      parsePart(rawPart({ seq: 4, role: 'person', kind: 'done', body: { schema: 1 } })).kind,
    ).toBe('unknown')
  })

  it('refuses a card whose params are not ids the app can use', () => {
    const card = (params: unknown) =>
      parsePart(rawPart({ seq: 1, kind: 'card', body: { schema: 1, card: 'playbook', params } }))
    expect(card({ playbook_id: '../x' }).kind).toBe('unknown')
    expect(card({ playbook_id: '33333333-3333-4333-8333-333333333333', extra: 'x' }).kind).toBe(
      'unknown',
    )
    expect(card({ playbook_id: '33333333-3333-4333-8333-333333333333' }).kind).toBe('card')
  })
})

describe('the choice a person message carries', () => {
  it('reads an unknown mode as normal and keeps the text and the targets', () => {
    const part = (body: Record<string, unknown>) =>
      parsePart(
        rawPart({ seq: 1, role: 'person', kind: 'text', body: { schema: 1, text: 'x', ...body } }),
      )
    expect(part({ mode: 'auto' })).toMatchObject({ kind: 'text', mode: 'normal', targets: null })
    expect(part({ mode: 'playbook', targets: ['debian'] })).toMatchObject({
      kind: 'text',
      text: 'x',
      mode: 'playbook',
      targets: ['debian'],
    })
  })
})

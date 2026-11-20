import { describe, expect, it } from 'vitest'
import { EMPTY_PARTS, mergeOptimistic, mergeParts } from './chat-parts'
import { done, person, rawPart } from './part-fixtures'
import { composerOpen, liveSuggestions } from './suggestions'

const chips = (seq: number, turn: string) =>
  rawPart({
    seq,
    turn_id: turn,
    kind: 'suggestions',
    body: { schema: 1, items: ['Show me the fleet'] },
  })

function held(...raws: ReturnType<typeof rawPart>[]) {
  return mergeParts(EMPTY_PARTS, raws, 'stream')
}

describe('liveSuggestions', () => {
  it('shows the chips of the newest answer, written before done', () => {
    const chat = held(
      person(1),
      chips(2, 't1'),
      rawPart({ seq: 3, turn_id: 't1', kind: 'done', body: { schema: 1 } }),
    )
    expect(liveSuggestions(chat.parts)?.seq).toBe(2)
  })

  it('hides them once a newer person message exists, even an unconfirmed one', () => {
    const chat = held(person(1), chips(2, 't1'), done(3, 1))
    expect(liveSuggestions(chat.parts)).not.toBeNull()
    const sent = mergeOptimistic(chat, 4, 'next', null)
    expect(liveSuggestions(sent.parts)).toBeNull()
  })

  it('hides them once a part of a newer turn exists', () => {
    const chat = held(
      person(1),
      chips(2, 't1'),
      rawPart({ seq: 3, turn_id: 't2', kind: 'stopped', body: { schema: 1 } }),
    )
    expect(liveSuggestions(chat.parts)).toBeNull()
  })

  it('offers only the newest chips when two turns each wrote some', () => {
    const chat = held(person(1), chips(2, 't1'), person(3), chips(4, 't2'))
    expect(liveSuggestions(chat.parts)?.seq).toBe(4)
  })

  it('does not treat a part with no turn as a newer turn', () => {
    const chat = held(
      person(1),
      chips(2, 't1'),
      rawPart({ seq: 3, turn_id: null, kind: 'paused', body: { schema: 1, reason: 'failed' } }),
    )
    expect(liveSuggestions(chat.parts)?.seq).toBe(2)
  })
})

describe('composerOpen', () => {
  const open = {
    ready: true,
    ended: false,
    unavailable: false,
    stateLoaded: true,
    gated: false,
    cooldown: 0,
  }

  it('is open only when nothing blocks the composer', () => {
    expect(composerOpen(open)).toBe(true)
    for (const block of [
      { ready: false },
      { ended: true },
      { unavailable: true },
      { stateLoaded: false },
      { gated: true },
      { cooldown: 3 },
    ]) {
      expect(composerOpen({ ...open, ...block })).toBe(false)
    }
  })
})

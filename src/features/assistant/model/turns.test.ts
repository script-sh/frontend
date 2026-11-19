import { describe, expect, it } from 'vitest'
import { EMPTY_PARTS, mergeOptimistic, mergeParts } from './chat-parts'
import { done, paused, person, type rawPart, session, tool } from './part-fixtures'
import { silentPause, working } from './turns'

const chatOf = (...raws: ReturnType<typeof rawPart>[]) => mergeParts(EMPTY_PARTS, raws, 'stream')

describe('working', () => {
  it('stays on while a message sent during a turn is unanswered, and ends on the turn that answers it', () => {
    const middle = chatOf(person(1), tool(2, 1), person(3), done(4, 1))
    expect(working(middle, session())).toBe(true)
    const finished = mergeParts(middle, [tool(5, 3), done(6, 3)], 'stream')
    expect(working(finished, session())).toBe(false)
  })

  it('is not stuck by an orphan turn that never wrote a terminal part', () => {
    const orphan = chatOf(person(1), tool(2, 1))
    expect(working(orphan, session())).toBe(true)
    const retried = mergeParts(orphan, [tool(3, 1), done(4, 1)], 'stream')
    expect(working(retried, session())).toBe(false)
  })

  it('is running when a newer turn has begun after the last message was answered', () => {
    const chat = chatOf(person(1), done(2, 1), tool(3, 1))
    expect(working(chat, session())).toBe(true)
  })

  it('is ended by the reaper pause after an orphan turn', () => {
    const orphan = chatOf(person(1), tool(2, 1), paused(3, 1, 'failed'))
    expect(working(orphan, session({ state: 'paused', pause_reason: 'failed' }))).toBe(false)
    expect(working(orphan, session())).toBe(false)
  })

  it('treats a paused session with no paused part as not working and reports its reason', () => {
    const silent = chatOf(person(1))
    const paused = session({ state: 'paused', pause_reason: 'ai_allowance_spent' })
    expect(working(silent, paused)).toBe(false)
    expect(silentPause(silent, paused)).toBe('ai_allowance_spent')
  })

  it('does not repeat a pause that a part above the newest message already shows', () => {
    const shown = chatOf(person(1), paused(2, 1))
    const state = session({ state: 'paused', pause_reason: 'session_cap' })
    expect(silentPause(shown, state)).toBeNull()
    const later = mergeParts(shown, [person(3)], 'stream')
    expect(silentPause(later, state)).toBe('session_cap')
  })

  it('counts a paused part above message 2 as settling it', () => {
    const chat = chatOf(person(1), done(2, 1), person(3), paused(4, null))
    expect(working(chat, session())).toBe(false)
  })

  it('is off for an ended session and on right after a send to a paused chat', () => {
    const chat = chatOf(person(1), tool(2, 1))
    expect(working(chat, session({ state: 'ended' }))).toBe(false)
    const sent = mergeOptimistic(chatOf(person(1), paused(2, 1)), 3, 'again', null)
    expect(working(sent, session({ state: 'paused', pause_reason: 'session_cap' }))).toBe(false)
    expect(working(sent, session({ state: 'active', pause_reason: null }))).toBe(true)
  })

  it('settles by the numbered rule or the unnumbered one, part by part', () => {
    const unnumbered = chatOf(person(1), tool(2, null), done(3, null))
    expect(working(unnumbered, session())).toBe(false)
    const mixed = chatOf(person(1), done(2, null), person(3), tool(4, 3), done(5, 1))
    expect(working(mixed, session())).toBe(true)
    const answered = mergeParts(mixed, [done(6, 3)], 'stream')
    expect(working(answered, session())).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import en from '@/shared/i18n/messages/en.json'
import ru from '@/shared/i18n/messages/ru.json'
import {
  pollInterval,
  ROLLOUT_REASONS,
  rolloutReason,
  SKIP_REASONS,
  skipReason,
} from './request-view'

function lookup(messages: Record<string, unknown>, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[part]
          : undefined,
      messages,
    )
}

describe('reasons', () => {
  it.each([
    ...Object.keys(ROLLOUT_REASONS).map((reason) => rolloutReason(reason)),
    ...Object.keys(SKIP_REASONS).map((reason) => skipReason(reason)),
  ])('has a label in both locales for %j', (label) => {
    if (!('key' in label)) throw new Error('a known reason fell through to its raw text')
    expect(lookup(en, label.key)).toEqual(expect.any(String))
    expect(lookup(ru, label.key)).toEqual(expect.any(String))
  })

  it('shows an unknown reason as the server wrote it, never blank', () => {
    expect(rolloutReason('a reason from tomorrow')).toEqual({ text: 'a reason from tomorrow' })
    expect(skipReason('new_reason')).toEqual({ text: 'new_reason' })
  })
})

describe('pollInterval', () => {
  const waiting = { rollout_state: 'waiting' as const, jobs: [] }

  it('polls fast while a job is queued or running, whatever the rollout says', () => {
    expect(pollInterval({ rollout_state: 'dispatched', jobs: [{ state: 'running' }] }, false)).toBe(
      3000,
    )
  })

  it('polls slowly while the version waits for a second admin', () => {
    expect(pollInterval(waiting, true)).toBe(30000)
    expect(pollInterval(waiting, false)).toBe(3000)
  })

  it('stops once nothing waits, queues or runs', () => {
    expect(
      pollInterval({ rollout_state: 'dispatched', jobs: [{ state: 'finished' }] }, false),
    ).toBe(false)
    expect(pollInterval({ rollout_state: 'none', jobs: [] }, false)).toBe(false)
  })
})

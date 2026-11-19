import { describe, expect, it } from 'vitest'
import { EMPTY_PARTS, mergeParts } from './chat-parts'
import { done, person, rawPart, tool } from './part-fixtures'
import { blocksOf, stepSeconds } from './timeline'

const at = (seconds: number): string =>
  new Date(Date.UTC(2026, 10, 17, 10, 0, seconds)).toISOString()
const timed = <T extends ReturnType<typeof rawPart>>(part: T, seconds: number): T => ({
  ...part,
  created_at: at(seconds),
})
const held = (...raws: ReturnType<typeof rawPart>[]) =>
  mergeParts(EMPTY_PARTS, raws, 'stream').parts

describe('blocksOf', () => {
  it('keeps a timeline live only while the turn runs and its newest part is a step', () => {
    const parts = held(person(1), timed(tool(2, 1), 1), timed(tool(3, 1), 3))
    const running = blocksOf(parts, true)
    expect(running.at(-1)).toMatchObject({ type: 'steps', live: true, seconds: null })
    expect(blocksOf(parts, false).at(-1)).toMatchObject({ type: 'steps', live: false })
  })

  it('folds as soon as anything follows the steps, even while the turn still runs', () => {
    const parts = held(
      person(1),
      timed(tool(2, 1), 1),
      rawPart({ seq: 3, body: { schema: 1, text: 'partial' }, answers_seq: 1 }),
    )
    const steps = blocksOf(parts, true).find((block) => block.type === 'steps')
    expect(steps).toMatchObject({ live: false })
  })

  it('measures from the first step to the part that follows, and never reads 0 s', () => {
    const parts = held(
      person(1),
      timed(tool(2, 1), 10),
      timed(tool(3, 1), 12),
      timed(done(4, 1), 16),
    )
    expect(blocksOf(parts, false).find((block) => block.type === 'steps')).toMatchObject({
      steps: [{ seq: 2 }, { seq: 3 }],
      seconds: 6,
    })
    const quick = held(person(1), timed(tool(2, 1), 10), timed(done(3, 1), 10))
    expect(blocksOf(quick, false).find((block) => block.type === 'steps')).toMatchObject({
      seconds: 1,
    })
  })

  it('splits two turns into two timelines', () => {
    const parts = held(person(1), tool(2, 1), done(3, 1), person(4), tool(5, 4), done(6, 4))
    expect(blocksOf(parts, false).filter((block) => block.type === 'steps')).toHaveLength(2)
  })
})

describe('stepSeconds', () => {
  it('is unknown without both stamps or when the clock runs backwards', () => {
    expect(stepSeconds(null, 5000)).toBeNull()
    expect(stepSeconds(5000, null)).toBeNull()
    expect(stepSeconds(5000, 4000)).toBeNull()
    expect(stepSeconds(0, 1499)).toBe(1)
    expect(stepSeconds(0, 1500)).toBe(2)
  })
})

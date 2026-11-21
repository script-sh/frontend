import { describe, expect, it } from 'vitest'
import { arrivedIndices } from './arrivals'

describe('steps that arrived with a new version', () => {
  it('marks the inserted step, not the ones that only moved down', () => {
    expect([...arrivedIndices(['a', 'b', 'c'], ['a', 'b', 'n', 'c'])]).toEqual([2])
  })

  it('counts a repeated step, so a second copy of an existing step is new', () => {
    expect([...arrivedIndices(['a', 'b'], ['a', 'b', 'a'])]).toEqual([2])
  })

  it('marks nothing when steps were only reordered or removed', () => {
    expect(arrivedIndices(['a', 'b', 'c'], ['c', 'a'])).toEqual(new Set())
  })
})

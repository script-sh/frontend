import { describe, expect, it } from 'vitest'
import { parsePageParam } from './use-playbook-list'

describe('parsePageParam', () => {
  it.each([
    ['1', 1, false],
    ['0', 1, false],
    ['-3', 1, false],
    ['abc', 1, false],
    ['2.5', 1, false],
    ['', 1, false],
  ])('rewrites ?page=%s to the canonical first page', (raw, page, canonical) => {
    expect(parsePageParam(raw)).toEqual({ page, canonical })
  })

  it.each([
    [null, 1],
    ['2', 2],
    ['999', 999],
  ])('leaves %s alone', (raw, page) => {
    expect(parsePageParam(raw)).toEqual({ page, canonical: true })
  })
})

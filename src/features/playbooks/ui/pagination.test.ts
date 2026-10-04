import { describe, expect, it } from 'vitest'
import { pageSlots } from './pagination'

describe('pageSlots', () => {
  it.each([
    [1, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 8, [1, 2, 3, 4, '…', 8]],
    [4, 8, [1, '…', 3, 4, 5, '…', 8]],
    [8, 8, [1, '…', 5, 6, 7, 8]],
    [2, 20, [1, 2, 3, 4, '…', 20]],
    [10, 20, [1, '…', 9, 10, 11, '…', 20]],
    [19, 20, [1, '…', 17, 18, 19, 20]],
  ])('page %i of %i', (page, totalPages, expected) => {
    const rendered = pageSlots(page, totalPages).map((slot) =>
      slot.kind === 'page' ? slot.value : '…',
    )
    expect(rendered).toEqual(expected)
  })
})

import { describe, expect, it, vi } from 'vitest'
import { resolveNames } from './machine-names'

describe('resolveNames', () => {
  it('reads further pages until every id is found, and no further', async () => {
    const pages = [
      { items: [{ id: 'a', name: 'web-1' }], total: 3 },
      { items: [{ id: 'b', name: 'web-2' }], total: 3 },
      { items: [{ id: 'c', name: 'web-3' }], total: 3 },
    ]
    const fetchPage = vi.fn(async (page: number) => pages[page] ?? { items: [], total: 3 })

    const names = await resolveNames(['b'], fetchPage, 1)

    expect(names.get('b')).toBe('web-2')
    expect(fetchPage).toHaveBeenCalledTimes(2)
  })

  it('leaves an id missing from every page unresolved instead of looping', async () => {
    const fetchPage = vi.fn(async () => ({ items: [{ id: 'a', name: 'web-1' }], total: 1 }))

    const names = await resolveNames(['gone'], fetchPage, 200)

    expect(names.has('gone')).toBe(false)
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })
})

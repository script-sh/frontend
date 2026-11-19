import { describe, expect, it } from 'vitest'
import { legacyPlaybookList, routes } from './routes'

const legacy = (search: string) => legacyPlaybookList(new URLSearchParams(search))

describe('legacyPlaybookList', () => {
  it('sends an old filtered bookmark to /playbooks with the same query', () => {
    expect(legacy('?tag=web&page=2')).toBe('/playbooks?tag=web&page=2')
    expect(legacy('?q=nginx+setup&tag=a%20b')).toBe('/playbooks?q=nginx+setup&tag=a+b')
  })

  it('leaves a bare or unrelated address to the assistant', () => {
    expect(legacy('?')).toBeNull()
    expect(legacy('')).toBeNull()
    expect(legacy('?utm_source=mail')).toBeNull()
  })

  it('drops a page that is not a number instead of carrying it over', () => {
    expect(legacy('?q=x&page=abc')).toBe('/playbooks?q=x')
  })
})

describe('routes.playbooks', () => {
  it('encodes the filter and omits the first page', () => {
    expect(routes.playbooks({ tag: 'a b' })).toBe('/playbooks?tag=a+b')
    expect(routes.playbooks({ page: 1 })).toBe('/playbooks')
    expect(routes.home()).toBe('/')
  })
})

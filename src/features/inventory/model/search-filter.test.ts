import { describe, expect, it } from 'vitest'
import type { SearchGroup } from '../api/inventory'
import { parseSearchFilter, versionCounts } from './search-filter'

const params = (entries: Record<string, string>) => ({
  get: (name: string) => entries[name] ?? null,
})

describe('parseSearchFilter', () => {
  it('drops a kind and a version the server would answer with a 422', () => {
    const filter = parseSearchFilter(params({ q: 'ssl', kind: 'cron', version: '~1.0', page: '0' }))

    expect(filter).toEqual({ q: 'ssl', kind: undefined, version: undefined, page: 1 })
  })

  it('keeps a comparison with a space after the operator', () => {
    expect(parseSearchFilter(params({ q: 'x', version: '< 1.1.1' })).version).toBe('< 1.1.1')
  })
})

describe('versionCounts', () => {
  it('counts a machine once per version however many places hold it', () => {
    const hit = (machine: string, location: string) => ({
      machine_id: machine,
      machine_name: machine,
      version: '2.31.0',
      location,
      detail: {},
    })
    const group: SearchGroup = {
      kind: 'python',
      name: 'requests',
      hits: [hit('a', '/opt/x'), hit('a', '/opt/y'), hit('b', '/opt/x')],
    }

    expect(versionCounts(group)).toEqual([{ version: '2.31.0', machines: 2 }])
  })
})

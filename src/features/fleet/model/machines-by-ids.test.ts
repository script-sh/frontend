import { describe, expect, it, vi } from 'vitest'
import type { MachinePage, MachineSummary } from '../api/fleet'
import { resolveMachines } from './machines-by-ids'

function machine(id: string, name: string): MachineSummary {
  return {
    id,
    workspace_id: 'ws',
    name,
    labels: {},
    os: null,
    arch: null,
    agent_version: null,
    enrolled_at: '2026-11-01T00:00:00Z',
    last_seen_at: null,
    online: true,
    revoked_at: null,
    token: null,
    playbooks: [],
    metrics_now: null,
  }
}

describe('resolveMachines', () => {
  it('reads further pages until every id is found, and no further', async () => {
    const pages: MachinePage[] = [
      { items: [machine('a', 'web-1')], total: 3 },
      { items: [machine('b', 'web-2')], total: 3 },
      { items: [machine('c', 'web-3')], total: 3 },
    ]
    const fetchPage = vi.fn(async (page: number) => pages[page] ?? { items: [], total: 3 })

    const { found, missing } = await resolveMachines(['b'], fetchPage, 1)

    expect(found.get('b')?.name).toBe('web-2')
    expect(missing).toEqual([])
    expect(fetchPage).toHaveBeenCalledTimes(2)
  })

  it('reports an id missing from every page instead of looping', async () => {
    const fetchPage = vi.fn(async () => ({ items: [machine('a', 'web-1')], total: 1 }))

    const { found, missing } = await resolveMachines(['a', 'gone'], fetchPage, 200)

    expect(found.has('a')).toBe(true)
    expect(missing).toEqual(['gone'])
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })

  it('stops on an empty page even when the total promises more', async () => {
    const fetchPage = vi.fn(async () => ({ items: [], total: 999 }))

    const { missing } = await resolveMachines(['x'], fetchPage, 200)

    expect(missing).toEqual(['x'])
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })
})

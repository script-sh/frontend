import { describe, expect, it } from 'vitest'
import { contextOf } from './context'
import { resolveDestination } from './destinations'

const WORKSPACE = '22222222-2222-4222-8222-222222222222'
const ID = '33333333-3333-4333-8333-333333333333'
const OTHER = '44444444-4444-4444-8444-444444444444'

const at = (path: string) => {
  const [pathname = '', query = ''] = path.split('?')
  return contextOf(pathname, new URLSearchParams(query))
}

describe('contextOf', () => {
  it('reads the ids and tabs of a playbook page, and the plain page when there is no tab', () => {
    expect(at(`/playbooks/${ID}`)).toEqual({
      destination: 'playbook',
      params: { playbook_id: ID, tab: 'steps' },
    })
    expect(at(`/playbooks/${ID}/edit`)).toEqual({
      destination: 'playbook',
      params: { playbook_id: ID },
    })
    expect(at(`/playbooks/${ID}?view=script`)).toEqual({
      destination: 'playbook',
      params: { playbook_id: ID, tab: 'script' },
    })
    expect(at(`/playbooks/${ID}/versions/${OTHER}`)).toEqual({
      destination: 'version',
      params: { playbook_id: ID, version_id: OTHER },
    })
  })

  it('keeps /playbooks/new apart from a playbook called new, and a tab outside the set is dropped', () => {
    expect(at('/playbooks/new')).toEqual({ destination: 'new_playbook', params: {} })
    expect(at(`/playbooks/${ID}/billing`)).toEqual({
      destination: 'playbook',
      params: { playbook_id: ID },
    })
  })

  it('compares only when both versions are there, else falls back to the versions tab', () => {
    expect(at(`/playbooks/${ID}/compare?base=${ID}&head=${OTHER}`)).toEqual({
      destination: 'compare',
      params: { playbook_id: ID, base_version_id: ID, head_version_id: OTHER },
    })
    expect(at(`/playbooks/${ID}/compare?base=${ID}`)).toEqual({
      destination: 'playbook',
      params: { playbook_id: ID, tab: 'versions' },
    })
  })

  it('drops the whole context when a required id is not a UUID, and only the param when optional', () => {
    expect(at('/playbooks/not-an-id')).toBeNull()
    expect(at(`/playbooks/${ID}/versions/..%2Fx`)).toBeNull()
    expect(at(`/fleet?playbook=${ID}&selector=env%3Dprod`)).toEqual({
      destination: 'fleet',
      params: { playbook_id: ID, selector: 'env=prod' },
    })
    expect(at(`/fleet?playbook=nope&q=web`)).toEqual({ destination: 'fleet', params: { q: 'web' } })
    expect(at(`/playbooks?q=${'x'.repeat(201)}&tag=web`)).toEqual({
      destination: 'playbooks',
      params: { tag: 'web' },
    })
  })

  it('maps a machine with its tab, requests with all, and a workspace with the page default', () => {
    expect(at(`/fleet/${ID}?tab=jobs`)).toEqual({
      destination: 'machine',
      params: { machine_id: ID, tab: 'jobs' },
    })
    expect(at(`/fleet/${ID}?tab=nope`)).toEqual({
      destination: 'machine',
      params: { machine_id: ID },
    })
    expect(at('/requests')).toEqual({ destination: 'requests', params: {} })
    expect(at('/requests?state=all')).toEqual({ destination: 'requests', params: { state: 'all' } })
    expect(at('/requests?state=pending')).toEqual({ destination: 'requests', params: {} })
    expect(at(`/requests/${ID}`)).toEqual({
      destination: 'request',
      params: { change_request_id: ID },
    })
    expect(at(`/workspaces/${WORKSPACE}`)).toEqual({
      destination: 'workspace_settings',
      params: { tab: 'members' },
    })
    expect(at(`/workspaces/${WORKSPACE}?tab=policy`)).toEqual({
      destination: 'workspace_settings',
      params: { tab: 'policy' },
    })
    expect(at(`/workspaces/${WORKSPACE}?tab=zzz`)).toBeNull()
    expect(at(`/workspaces/${WORKSPACE}/operators/${ID}`)).toEqual({
      destination: 'operator',
      params: { operator_id: ID },
    })
    expect(at('/settings')).toEqual({ destination: 'account_settings', params: {} })
  })

  it('sends no context from the assistant itself, explore, invitations or an unknown route', () => {
    for (const path of [
      '/',
      '/assistant',
      `/assistant/${ID}`,
      '/explore',
      `/explore/${ID}`,
      '/invite?token=x',
      '/settings/security',
      '/nowhere',
      `/playbooks/${ID}/versions/${OTHER}/extra`,
      `/fleet/${ID}/extra`,
      '',
    ]) {
      expect(at(path), path).toBeNull()
    }
  })

  it('reads back what resolveDestination writes, so the two tables cannot drift', () => {
    const pages: [string, Record<string, string>][] = [
      ['playbooks', { q: 'nginx', tag: 'web' }],
      ['playbook', { playbook_id: ID, tab: 'script' }],
      ['version', { playbook_id: ID, version_id: OTHER }],
      ['compare', { playbook_id: ID, base_version_id: ID, head_version_id: OTHER }],
      ['new_playbook', {}],
      ['fleet', { q: 'db', status: 'online' }],
      ['machine', { machine_id: ID, tab: 'services' }],
      ['requests', { state: 'all' }],
      ['request', { change_request_id: ID }],
      ['workspace_settings', { tab: 'notifications' }],
      ['operator', { operator_id: ID }],
      ['account_settings', {}],
    ]
    for (const [destination, params] of pages) {
      const href = resolveDestination({ destination, params }, WORKSPACE)
      expect(href, destination).not.toBeNull()
      expect(at(String(href)), destination).toEqual({ destination, params })
    }
  })
})

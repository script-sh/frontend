import { describe, expect, it } from 'vitest'
import { resolveDestination } from './destinations'

const WORKSPACE = '22222222-2222-4222-8222-222222222222'
const ID = '33333333-3333-4333-8333-333333333333'
const OTHER = '44444444-4444-4444-8444-444444444444'

const resolve = (destination: unknown, params: unknown) =>
  resolveDestination({ destination, params }, WORKSPACE)

describe('resolveDestination', () => {
  it('maps the playbooks destination to the list at /playbooks with its filter', () => {
    expect(resolve('playbooks', {})).toBe('/playbooks')
    expect(resolve('playbooks', { q: 'nginx', tag: 'web' })).toBe('/playbooks?q=nginx&tag=web')
  })

  it('refuses what the server would never write', () => {
    expect(resolve('https://evil.example', {})).toBeNull()
    expect(resolve('__proto__', {})).toBeNull()
    expect(resolve('playbook', { playbook_id: ID, extra: 'x' })).toBeNull()
    expect(resolve('playbook', {})).toBeNull()
    expect(resolve('playbook', { playbook_id: '../x' })).toBeNull()
    expect(resolve('playbook', { playbook_id: ID, tab: 'billing' })).toBeNull()
    expect(resolve('playbook', { playbook_id: 5 })).toBeNull()
    expect(resolve('workspace_settings', {})).toBeNull()
    expect(resolve('playbooks', { q: 'x'.repeat(201) })).toBeNull()
    expect(resolve('playbooks', [])).toBeNull()
  })

  it('builds the path only through the route helpers', () => {
    expect(resolve('playbook', { playbook_id: ID, tab: 'script' })).toBe(
      `/playbooks/${ID}?view=script`,
    )
    expect(
      resolve('compare', { playbook_id: ID, base_version_id: ID, head_version_id: OTHER }),
    ).toBe(`/playbooks/${ID}/compare?base=${ID}&head=${OTHER}`)
    expect(resolve('machine', { machine_id: ID, tab: 'overview' })).toBe(`/fleet/${ID}`)
    expect(resolve('fleet', { status: 'bogus', q: 'a b' })).toBe('/fleet?q=a+b')
    expect(resolve('requests', { state: 'pending' })).toBe('/requests')
    expect(resolve('requests', { state: 'approved' })).toBe('/requests?state=all')
  })

  it('takes the workspace from the chat, never from a param', () => {
    expect(resolve('workspace_settings', { tab: 'ai' })).toBe(`/workspaces/${WORKSPACE}?tab=ai`)
    expect(resolve('operator', { operator_id: ID })).toBe(
      `/workspaces/${WORKSPACE}/operators/${ID}`,
    )
    expect(resolve('workspace_settings', { tab: 'ai', workspace_id: OTHER })).toBeNull()
  })
})

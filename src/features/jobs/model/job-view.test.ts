import { describe, expect, it } from 'vitest'
import {
  dispatchPlan,
  isLive,
  jobBadge,
  jobErrorKey,
  permissionFor,
  requesterOf,
  stepSummary,
} from './job-view'

describe('job badge', () => {
  it('reads the outcome only once the job finished, and drift is a warning, not a pass', () => {
    expect(jobBadge({ state: 'running', outcome: null })).toEqual({
      tone: 'accent',
      key: 'state.running',
    })
    expect(jobBadge({ state: 'finished', outcome: 'drift' }).tone).toBe('attention')
    expect(jobBadge({ state: 'finished', outcome: 'clean' }).tone).toBe('success')
    expect(jobBadge({ state: 'expired', outcome: null }).key).toBe('state.expired')
    expect(jobBadge({ state: 'awaiting_reboot', outcome: null })).toEqual({
      tone: 'accent',
      key: 'state.awaiting_reboot',
    })
  })
})

describe('job lists', () => {
  it('keep polling while any job may still change', () => {
    expect(isLive([{ state: 'finished' }, { state: 'queued' }])).toBe(true)
    expect(isLive([{ state: 'awaiting_reboot' }])).toBe(true)
    expect(isLive([{ state: 'finished' }, { state: 'cancelled' }, { state: 'expired' }])).toBe(
      false,
    )
  })

  it('name a command that ran apart from a change, failures first, and hide neither', () => {
    expect(
      stepSummary([
        { status: 'ok' },
        { status: 'ran' },
        { status: 'changed' },
        { status: 'failed' },
      ]),
    ).toEqual([
      { key: 'failed', count: 1 },
      { key: 'changed', count: 1 },
      { key: 'ran', count: 1 },
    ])
    expect(stepSummary([{ status: 'ok' }, { status: 'unchecked' }])).toEqual([])
  })

  it('translate only the reasons the server is known to give', () => {
    expect(jobErrorKey('superseded')).toBe('error.superseded')
    expect(jobErrorKey('pull answered 410 (link expired)')).toBeNull()
  })

  it('ask admins to apply and editors to check', () => {
    expect([permissionFor('apply'), permissionFor('check')]).toEqual(['manage', 'edit'])
  })

  it('ask for admin to reboot and for an editor to inspect', () => {
    expect([permissionFor('reboot'), permissionFor('inspect')]).toEqual(['manage', 'edit'])
  })
})

describe('requesterOf', () => {
  it('names the operator of an agent job and its change request, never "nobody"', () => {
    expect(
      requesterOf({
        requested_by: null,
        requested_by_operator: { id: 'op-1', name: 'claude' },
        change_request_id: 'cr-1',
      }),
    ).toEqual({ kind: 'operator', name: 'claude', requestId: 'cr-1' })
  })

  it('names a person by username, or by id when the account has none', () => {
    expect(
      requesterOf({
        requested_by: { id: 7, username: null },
        requested_by_operator: null,
        change_request_id: null,
      }),
    ).toEqual({ kind: 'person', name: '#7' })
  })
})

describe('dispatch plan', () => {
  const fleet = [
    { id: 'a', name: 'web-01', labels: { role: 'web', env: 'prod' } },
    { id: 'b', name: 'db-01', labels: { role: 'db', env: 'prod' } },
  ]

  it('reaches no machine until one is chosen: an empty label field never means the whole fleet', () => {
    expect(dispatchPlan('labels', fleet, [], '  ').matched).toEqual([])
    expect(dispatchPlan('machines', fleet, ['gone'], '').matched).toEqual([])
    expect(dispatchPlan('labels', fleet, [], 'role').matched).toBeNull()
    expect(
      dispatchPlan('labels', fleet, [], 'env=prod, role=web').matched?.map((m) => m.name),
    ).toEqual(['web-01'])
    expect(dispatchPlan('all', fleet, [], 'role=db')).toEqual({
      target: { selector: '' },
      matched: fleet,
    })
  })
})

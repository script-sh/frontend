import { describe, expect, it } from 'vitest'
import type { Operator } from '../api/operators'
import { createRequest, emptyForm, formOf, patchRequest, riskChoices } from './operator-form'

const operator: Operator = {
  id: 'op-1',
  kind: 'external',
  name: 'claude',
  state: 'active',
  risk_ceiling: 'act',
  capabilities: ['list_machines'],
  selector: { env: 'prod', role: 'web' },
  playbook_ids: ['pb-1'],
  limits: { calls_per_minute: 10, max_machines: 3, open_change_requests: 2, checks_per_day: 0 },
  created_by: null,
  created_at: '2026-11-01T00:00:00Z',
  revoked_at: null,
  keys: [],
}

describe('the operator form', () => {
  it('clears a bound with an explicit null on edit, never by leaving it out', () => {
    const form = formOf(operator)
    form.capabilities = { kind: 'all' }
    form.machines = { kind: 'all' }
    form.playbooks = { kind: 'all' }

    const body = patchRequest(form, 'external')

    expect(body).toHaveProperty('capabilities', null)
    expect(body).toHaveProperty('selector', null)
    expect(body).toHaveProperty('playbook_ids', null)
  })

  it('leaves an unbounded field out of a create, where null would be a value', () => {
    const body = createRequest({ ...emptyForm(), name: ' agent ' })

    expect(body).not.toHaveProperty('capabilities')
    expect(body).not.toHaveProperty('selector')
    expect(body).not.toHaveProperty('playbook_ids')
    expect(body.name).toBe('agent')
  })

  it('sends the limits whole, so a field left alone is not reset to its default', () => {
    expect(patchRequest(formOf(operator), 'external').limits).toEqual(operator.limits)
  })

  it('round-trips the selector between the object it reads and the string it writes', () => {
    expect(patchRequest(formOf(operator), 'external').selector).toBe('env=prod,role=web')
  })

  it("leaves the name out of the assistant's patch, which the server refuses outright", () => {
    const form = { ...formOf(operator), name: 'Assistant' }

    expect(patchRequest(form, 'assistant')).not.toHaveProperty('name')
    expect(patchRequest(form, 'external')).toHaveProperty('name', 'Assistant')
  })

  it('keeps an act ceiling an admin cannot pick, so Save never lowers it', () => {
    expect(riskChoices('act')).toContain('act')
    expect(riskChoices('propose')).not.toContain('act')
    expect(patchRequest(formOf(operator), 'external').risk_ceiling).toBe('act')
  })
})

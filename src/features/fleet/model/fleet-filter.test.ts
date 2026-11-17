import { describe, expect, it } from 'vitest'
import { fleetQuery, labelsFrom, labelsText, parseFleetFilter } from './fleet-filter'

describe('fleet filter', () => {
  it('reads labels one per line or comma-separated and drops the blanks', () => {
    expect(labelsFrom('role=web\n\n env=prod , zone=a\n')).toEqual([
      'role=web',
      'env=prod',
      'zone=a',
    ])
  })

  it('writes labels back in a form it reads again', () => {
    const labels = { env: 'prod', role: 'web' }
    expect(labelsFrom(labelsText(labels))).toEqual(['env=prod', 'role=web'])
  })

  it('ignores a status the server does not know, so the list is not silently empty', () => {
    expect(parseFleetFilter(new URLSearchParams('status=dead&page=0')).status).toBeUndefined()
    expect(parseFleetFilter(new URLSearchParams('status=online')).status).toBe('online')
  })

  it('drops a playbook that is not a UUID, so one bad link is not a 422 for the whole list', () => {
    const id = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    expect(parseFleetFilter(new URLSearchParams('playbook=web')).playbook).toBeUndefined()
    expect(parseFleetFilter(new URLSearchParams(`playbook=${id}x`)).playbook).toBeUndefined()
    expect(parseFleetFilter(new URLSearchParams(`playbook=${id}`)).playbook).toBe(id)
  })

  it('keeps the playbook through another filter change and goes back to the first page', () => {
    const id = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    const filter = parseFleetFilter(new URLSearchParams(`playbook=${id}&page=3`))
    expect(fleetQuery(filter, { q: 'web' })).toMatchObject({ playbook: id, q: 'web', page: 1 })
    expect(fleetQuery(filter, { playbook: undefined }).playbook).toBeUndefined()
  })
})

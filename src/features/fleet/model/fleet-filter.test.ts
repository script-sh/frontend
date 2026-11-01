import { describe, expect, it } from 'vitest'
import { labelsFrom, labelsText, parseFleetFilter } from './fleet-filter'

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
})

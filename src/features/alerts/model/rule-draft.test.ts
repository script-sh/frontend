import { describe, expect, it } from 'vitest'
import { emptyDraft, problemOf, requestOf, selectorLines } from './rule-draft'

const named = { ...emptyDraft(), name: 'High CPU' }

describe('problemOf', () => {
  it('asks a silent rule for nothing but a name', () => {
    expect(problemOf({ ...named, metric: 'silent', threshold: '', forMinutes: '' })).toBeNull()
  })

  it.each([
    ['cpu', '101'],
    ['memory_percent', '-1'],
    ['swap_mb', '-5'],
  ] as const)('refuses %s at %s', (metric, threshold) => {
    expect(problemOf({ ...named, metric, threshold })).toBe('range')
  })

  it('allows a swap threshold above 100, since it is megabytes', () => {
    expect(problemOf({ ...named, metric: 'swap_mb', threshold: '2048' })).toBeNull()
  })

  it.each(['0', '1441', '2.5', ''])('refuses %s minutes on a measured metric', (forMinutes) => {
    expect(problemOf({ ...named, forMinutes })).toBe('minutes')
  })

  it('takes a mount only on a disk rule and only when it starts with a slash', () => {
    expect(problemOf({ ...named, mount: '/data' })).toBe('mount')
    expect(problemOf({ ...named, metric: 'disk_percent', mount: 'data' })).toBe('mount')
    expect(problemOf({ ...named, metric: 'disk_percent', mount: '/data' })).toBeNull()
  })
})

describe('requestOf', () => {
  it('sends a silent rule with the zeros the server expects, whatever is left in the form', () => {
    const body = requestOf({
      ...named,
      metric: 'silent',
      operator: '<',
      threshold: '77',
      forMinutes: '9',
      mount: '/x',
    })

    expect([body.operator, body.threshold, body.for_minutes, body.mount]).toEqual(['>', 0, 0, null])
  })

  it('drops a mount typed before the metric was changed away from a disk', () => {
    expect(requestOf({ ...named, metric: 'cpu', mount: '/data' }).mount).toBeNull()
  })
})

describe('selectorLines', () => {
  it('splits on lines and commas and drops blanks', () => {
    expect(selectorLines('role=web, env=prod\n\n  zone=a ')).toEqual([
      'role=web',
      'env=prod',
      'zone=a',
    ])
  })
})

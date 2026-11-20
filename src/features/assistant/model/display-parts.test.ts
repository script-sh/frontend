import { describe, expect, it } from 'vitest'
import { parsePart } from './chat-parts'
import { rawPart } from './part-fixtures'

function chart(overrides: Record<string, unknown> = {}) {
  return rawPart({
    seq: 1,
    kind: 'chart',
    body: {
      schema: 1,
      kind: 'bar',
      title: 'Machines',
      x: ['a', 'b'],
      series: [{ name: 'up', values: [1, 2] }],
      sources: ['list_machines'],
      ...overrides,
    },
  })
}

function table(overrides: Record<string, unknown> = {}) {
  return rawPart({
    seq: 1,
    kind: 'table',
    body: {
      schema: 1,
      columns: ['name', 'cpu'],
      rows: [['web-1', 4]],
      sources: ['list_machines'],
      ...overrides,
    },
  })
}

const kindOf = (raw: ReturnType<typeof rawPart>) => parsePart(raw).kind

describe('chart part validation', () => {
  it('accepts a well-formed chart and a one-series pie', () => {
    expect(kindOf(chart())).toBe('chart')
    expect(kindOf(chart({ kind: 'pie' }))).toBe('chart')
  })

  it('rejects a pie with two series', () => {
    const series = [
      { name: 'a', values: [1, 2] },
      { name: 'b', values: [3, 4] },
    ]
    expect(kindOf(chart({ kind: 'pie', series }))).toBe('unknown')
    expect(kindOf(chart({ kind: 'bar', series }))).toBe('chart')
  })

  it('rejects a series whose length differs from x, in either direction', () => {
    expect(kindOf(chart({ series: [{ name: 'up', values: [1] }] }))).toBe('unknown')
    expect(kindOf(chart({ series: [{ name: 'up', values: [1, 2, 3] }] }))).toBe('unknown')
  })

  it('rejects numbers that are not finite', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '3']) {
      expect(kindOf(chart({ series: [{ name: 'up', values: [1, bad] }] }))).toBe('unknown')
    }
  })

  it('enforces the series and point bounds on both sides', () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ name: `s${index}`, values: [1, 2] }))
    expect(kindOf(chart({ series: many(6) }))).toBe('chart')
    expect(kindOf(chart({ series: many(7) }))).toBe('unknown')
    const points = (count: number) => Array.from({ length: count }, (_, index) => index)
    const wide = (count: number) =>
      chart({
        x: points(count).map(String),
        series: [{ name: 'up', values: points(count) }],
      })
    expect(kindOf(wide(200))).toBe('chart')
    expect(kindOf(wide(201))).toBe('unknown')
  })

  it('rejects an unknown kind, a missing title, and empty sources', () => {
    expect(kindOf(chart({ kind: 'radar' }))).toBe('unknown')
    expect(kindOf(chart({ title: undefined }))).toBe('unknown')
    expect(kindOf(chart({ sources: [] }))).toBe('unknown')
  })
})

describe('table part validation', () => {
  it('accepts strings and finite numbers', () => {
    expect(kindOf(table())).toBe('table')
  })

  it('rejects a row whose width differs from the columns', () => {
    expect(kindOf(table({ rows: [['web-1']] }))).toBe('unknown')
    expect(kindOf(table({ rows: [['web-1', 4, 5]] }))).toBe('unknown')
  })

  it('rejects a cell that is neither a string nor a finite number', () => {
    for (const bad of [null, true, Number.POSITIVE_INFINITY, Number.NaN, { a: 1 }]) {
      expect(kindOf(table({ rows: [['web-1', bad]] }))).toBe('unknown')
    }
  })

  it('enforces the column and row bounds on both sides', () => {
    const columns = (count: number) => Array.from({ length: count }, (_, index) => `c${index}`)
    const rows = (count: number, width: number) =>
      Array.from({ length: count }, () => columns(width))
    expect(kindOf(table({ columns: columns(12), rows: rows(1, 12) }))).toBe('table')
    expect(kindOf(table({ columns: columns(13), rows: rows(1, 13) }))).toBe('unknown')
    expect(kindOf(table({ columns: columns(2), rows: rows(100, 2) }))).toBe('table')
    expect(kindOf(table({ columns: columns(2), rows: rows(101, 2) }))).toBe('unknown')
  })
})

describe('suggestions part validation', () => {
  const suggestions = (items: unknown) =>
    rawPart({ seq: 1, kind: 'suggestions', body: { schema: 1, items } })

  it('accepts one to three strings and rejects four', () => {
    expect(kindOf(suggestions(['Show me the fleet']))).toBe('suggestions')
    expect(kindOf(suggestions(['aaa', 'bbb', 'ccc']))).toBe('suggestions')
    expect(kindOf(suggestions(['aaa', 'bbb', 'ccc', 'ddd']))).toBe('unknown')
  })

  it('rejects a non-string item and an item outside 3 to 80 characters', () => {
    expect(kindOf(suggestions(['aaa', 3]))).toBe('unknown')
    expect(kindOf(suggestions(['ab']))).toBe('unknown')
    expect(kindOf(suggestions(['a'.repeat(80)]))).toBe('suggestions')
    expect(kindOf(suggestions(['a'.repeat(81)]))).toBe('unknown')
  })

  it('is never accepted from a person', () => {
    const raw = rawPart({
      seq: 1,
      role: 'person',
      agent: null,
      kind: 'suggestions',
      body: { schema: 1, items: ['aaa'] },
    })
    expect(kindOf(raw)).toBe('unknown')
  })
})

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ROWS,
  MAX_ROWS,
  MIN_ROWS,
  move,
  reconcile,
  stepSpan,
  type WidgetPlacement,
} from './board-layout'

const placements: WidgetPlacement[] = [
  { id: 'steps', defaultSpan: 8, minSpan: 6 },
  { id: 'run', defaultSpan: 4 },
  { id: 'facts', defaultSpan: 4 },
  { id: 'usage', defaultSpan: 6, defaultHidden: true },
]

const ids = (layout: { items: Array<{ id: string }> }) => layout.items.map((item) => item.id)

describe('reconcile', () => {
  it('keeps the saved order and drops widgets the registry no longer has', () => {
    const saved = {
      items: [
        { id: 'facts', span: 4, height: 'auto', collapsed: true, hidden: false },
        { id: 'gone', span: 6 },
        { id: 'steps', span: 12 },
        { id: 'run', span: 4 },
        { id: 'usage', span: 6, hidden: false },
      ],
    }
    const layout = reconcile(saved, placements)
    expect(ids(layout)).toEqual(['facts', 'steps', 'run', 'usage'])
    expect(layout.items[0]?.collapsed).toBe(true)
    expect(layout.items[3]?.hidden).toBe(false)
  })

  it('places a widget new to the registry right after its nearest saved predecessor', () => {
    const saved = { items: [{ id: 'run' }, { id: 'steps' }, { id: 'usage' }] }
    expect(ids(reconcile(saved, placements))).toEqual(['run', 'facts', 'steps', 'usage'])
  })

  it('puts a new first widget at the top and keeps it at its default visibility', () => {
    const saved = { items: [{ id: 'run' }, { id: 'facts' }] }
    const layout = reconcile(saved, placements)
    expect(ids(layout)).toEqual(['steps', 'run', 'facts', 'usage'])
    expect(layout.items[3]?.hidden).toBe(true)
  })

  it('never lets a stored span go below the widget minimum or off the allowed spans', () => {
    const saved = {
      items: [
        { id: 'steps', span: 3 },
        { id: 'run', span: 7 },
        { id: 'facts', span: 'x' },
      ],
    }
    const spans = reconcile(saved, placements).items.map((item) => item.span)
    expect(spans.slice(0, 3)).toEqual([6, 6, 4])
  })

  it('falls back to the default on corrupt storage and ignores duplicate ids', () => {
    expect(ids(reconcile('nonsense', placements))).toEqual(['steps', 'run', 'facts', 'usage'])
    const saved = { items: [{ id: 'run', span: 12 }, { id: 'run', span: 3 }, null, { id: 7 }] }
    const layout = reconcile(saved, placements)
    expect(layout.items.filter((item) => item.id === 'run')).toHaveLength(1)
    expect(layout.items.find((item) => item.id === 'run')?.span).toBe(12)
  })
})

describe('row heights', () => {
  it('keeps every height on the row grid, whatever storage holds', () => {
    const saved = {
      items: [
        { id: 'steps', rows: 'm' },
        { id: 'run', rows: 0 },
        { id: 'facts', rows: 99 },
        { id: 'usage', rows: 4.6 },
      ],
    }
    const rows = reconcile(saved, placements).items.map((item) => item.rows)
    expect(rows).toEqual([DEFAULT_ROWS, MIN_ROWS, MAX_ROWS, 5])
  })
})

describe('layout operations', () => {
  it('moves a widget onto the slot of another in both directions', () => {
    const layout = reconcile(null, placements)
    expect(ids(move(layout, 'steps', 'facts'))).toEqual(['run', 'facts', 'steps', 'usage'])
    expect(ids(move(layout, 'usage', 'run'))).toEqual(['steps', 'usage', 'run', 'facts'])
  })

  it('steps a span through the allowed widths and stops at both ends', () => {
    const layout = reconcile(null, placements)
    const narrower = stepSpan(stepSpan(layout, 'steps', -1, 6), 'steps', -1, 6)
    expect(narrower.items[0]?.span).toBe(6)
    const wider = stepSpan(stepSpan(layout, 'steps', 1, 6), 'steps', 1, 6)
    expect(wider.items[0]?.span).toBe(12)
  })
})

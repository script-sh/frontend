export const SPANS = [3, 4, 6, 8, 12] as const
export type Span = (typeof SPANS)[number]

export const MIN_ROWS = 3
export const MAX_ROWS = 14
export const DEFAULT_ROWS = 5

export type LayoutItem = {
  id: string
  span: Span
  rows: number
  collapsed: boolean
  hidden: boolean
}

export type BoardLayout = { items: LayoutItem[] }

export type WidgetPlacement = {
  id: string
  defaultSpan: Span
  minSpan?: Span
  defaultRows?: number
  defaultHidden?: boolean
}

function minOf(placement: WidgetPlacement): Span {
  return placement.minSpan ?? SPANS[0]
}

export function clampSpan(span: number, minSpan: Span): Span {
  const allowed = SPANS.filter((candidate) => candidate >= minSpan)
  let best: Span = allowed[0] ?? 12
  for (const candidate of allowed) {
    if (Math.abs(candidate - span) < Math.abs(best - span)) best = candidate
  }
  return best
}

export function clampRows(rows: number): number {
  return Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.round(rows)))
}

function placed(placement: WidgetPlacement): LayoutItem {
  return {
    id: placement.id,
    span: clampSpan(placement.defaultSpan, minOf(placement)),
    rows: clampRows(placement.defaultRows ?? DEFAULT_ROWS),
    collapsed: false,
    hidden: placement.defaultHidden ?? false,
  }
}

export function defaultLayout(placements: readonly WidgetPlacement[]): BoardLayout {
  return { items: placements.map(placed) }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function restored(raw: unknown, placement: WidgetPlacement): LayoutItem {
  const fallback = placed(placement)
  if (!isRecord(raw)) return fallback
  const span =
    typeof raw.span === 'number' && Number.isFinite(raw.span)
      ? clampSpan(raw.span, minOf(placement))
      : fallback.span
  const rows =
    typeof raw.rows === 'number' && Number.isFinite(raw.rows) ? clampRows(raw.rows) : fallback.rows
  return {
    id: placement.id,
    span,
    rows,
    collapsed: typeof raw.collapsed === 'boolean' ? raw.collapsed : fallback.collapsed,
    hidden: typeof raw.hidden === 'boolean' ? raw.hidden : fallback.hidden,
  }
}

export function reconcile(saved: unknown, placements: readonly WidgetPlacement[]): BoardLayout {
  const savedItems = isRecord(saved) && Array.isArray(saved.items) ? saved.items : null
  if (savedItems === null) return defaultLayout(placements)

  const byId = new Map(placements.map((placement) => [placement.id, placement]))
  const items: LayoutItem[] = []
  const seen = new Set<string>()
  for (const raw of savedItems) {
    if (!isRecord(raw) || typeof raw.id !== 'string') continue
    const placement = byId.get(raw.id)
    if (placement === undefined || seen.has(raw.id)) continue
    seen.add(raw.id)
    items.push(restored(raw, placement))
  }

  placements.forEach((placement, order) => {
    if (seen.has(placement.id)) return
    const anchor = placements
      .slice(0, order)
      .reverse()
      .find((earlier) => seen.has(earlier.id))
    const at = anchor === undefined ? 0 : items.findIndex((item) => item.id === anchor.id) + 1
    items.splice(at, 0, placed(placement))
    seen.add(placement.id)
  })

  return { items }
}

function update(
  layout: BoardLayout,
  id: string,
  change: (item: LayoutItem) => LayoutItem,
): BoardLayout {
  return { items: layout.items.map((item) => (item.id === id ? change(item) : item)) }
}

export function move(layout: BoardLayout, id: string, overId: string): BoardLayout {
  const from = layout.items.findIndex((item) => item.id === id)
  const to = layout.items.findIndex((item) => item.id === overId)
  if (from === -1 || to === -1 || from === to) return layout
  const items = [...layout.items]
  const [moved] = items.splice(from, 1)
  if (moved === undefined) return layout
  items.splice(to, 0, moved)
  return { items }
}

export function resize(layout: BoardLayout, id: string, span: number, minSpan: Span): BoardLayout {
  return update(layout, id, (item) => ({ ...item, span: clampSpan(span, minSpan) }))
}

export function stepSpan(
  layout: BoardLayout,
  id: string,
  direction: 1 | -1,
  minSpan: Span,
): BoardLayout {
  const allowed = SPANS.filter((candidate) => candidate >= minSpan)
  return update(layout, id, (item) => {
    const index = allowed.indexOf(item.span)
    const next = allowed[Math.min(allowed.length - 1, Math.max(0, index + direction))]
    return next === undefined ? item : { ...item, span: next }
  })
}

export function setRows(layout: BoardLayout, id: string, rows: number): BoardLayout {
  return update(layout, id, (item) => ({ ...item, rows: clampRows(rows) }))
}

export function setCollapsed(layout: BoardLayout, id: string, collapsed: boolean): BoardLayout {
  return update(layout, id, (item) => ({ ...item, collapsed }))
}

export function setHidden(layout: BoardLayout, id: string, hidden: boolean): BoardLayout {
  return update(layout, id, (item) => ({
    ...item,
    hidden,
    collapsed: hidden ? item.collapsed : false,
  }))
}

export function showAt(layout: BoardLayout, id: string, beforeId: string | null): BoardLayout {
  const shown = setHidden(layout, id, false)
  if (beforeId === null) return shown
  return move(shown, id, beforeId)
}

export function stepRows(layout: BoardLayout, id: string, direction: 1 | -1): BoardLayout {
  return update(layout, id, (item) => ({ ...item, rows: clampRows(item.rows + direction) }))
}

export type Position = { x: number; y: number }
export type Size = { width: number; height: number }
export type Viewport = { width: number; height: number }

export const WINDOW_WIDTH = 380
export const WINDOW_HEIGHT = 520
export const NUDGE_STEP = 16
export const WINDOW_MARGIN = 24

const STORAGE_KEY = 'sh:assistant:window'

export function windowSize(viewport: Viewport): Size {
  return {
    width: Math.min(WINDOW_WIDTH, viewport.width),
    height: Math.min(WINDOW_HEIGHT, viewport.height),
  }
}

function within(value: number, max: number): number {
  return Math.min(Math.max(value, 0), Math.max(max, 0))
}

export function clampPosition(position: Position, size: Size, viewport: Viewport): Position {
  return {
    x: within(position.x, viewport.width - size.width),
    y: within(position.y, viewport.height - size.height),
  }
}

export function defaultPosition(size: Size, viewport: Viewport): Position {
  return clampPosition(
    {
      x: viewport.width - size.width - WINDOW_MARGIN,
      y: viewport.height - size.height - WINDOW_MARGIN,
    },
    size,
    viewport,
  )
}

export function dragTo(
  pointer: Position,
  grab: Position,
  size: Size,
  viewport: Viewport,
): Position {
  return clampPosition({ x: pointer.x - grab.x, y: pointer.y - grab.y }, size, viewport)
}

const ARROWS: Readonly<Record<string, Position>> = {
  ArrowLeft: { x: -NUDGE_STEP, y: 0 },
  ArrowRight: { x: NUDGE_STEP, y: 0 },
  ArrowUp: { x: 0, y: -NUDGE_STEP },
  ArrowDown: { x: 0, y: NUDGE_STEP },
}

export function nudge(
  position: Position,
  key: string,
  size: Size,
  viewport: Viewport,
): Position | null {
  const delta = Object.hasOwn(ARROWS, key) ? ARROWS[key] : undefined
  if (delta === undefined) return null
  return clampPosition({ x: position.x + delta.x, y: position.y + delta.y }, size, viewport)
}

export function parseStoredPosition(raw: string | null): Position | null {
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { x, y } = value as { x?: unknown; y?: unknown }
    return typeof x === 'number' &&
      Number.isFinite(x) &&
      typeof y === 'number' &&
      Number.isFinite(y)
      ? { x, y }
      : null
  } catch {
    return null
  }
}

export function readPosition(): Position | null {
  try {
    return parseStoredPosition(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

export function writePosition(position: Position): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position))
  } catch {
    return
  }
}

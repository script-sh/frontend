export type Position = { x: number; y: number }
export type Size = { width: number; height: number }
export type Viewport = { width: number; height: number }

export const WINDOW_WIDTH = 380
export const WINDOW_HEIGHT = 520
export const NUDGE_STEP = 16
export const WINDOW_MARGIN = 24
export const MIN_WIDTH = 320
export const MIN_HEIGHT = 360

const STORAGE_KEY = 'sh:assistant:window'
const SIZE_KEY = 'sh:assistant:window-size'

const DEFAULT_SIZE: Size = { width: WINDOW_WIDTH, height: WINDOW_HEIGHT }

export function windowSize(viewport: Viewport, preferred: Size = DEFAULT_SIZE): Size {
  return {
    width: Math.min(Math.max(preferred.width, MIN_WIDTH), viewport.width),
    height: Math.min(Math.max(preferred.height, MIN_HEIGHT), viewport.height),
  }
}

export type Edges = { left: boolean; right: boolean; top: boolean; bottom: boolean }
export type Frame = Position & Size

function between(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), Math.max(high, low))
}

export function resizeFrom(start: Frame, edges: Edges, delta: Position, viewport: Viewport): Frame {
  let left = start.x
  let top = start.y
  let right = start.x + start.width
  let bottom = start.y + start.height
  if (edges.left) left = between(left + delta.x, 0, right - MIN_WIDTH)
  if (edges.right) right = between(right + delta.x, left + MIN_WIDTH, viewport.width)
  if (edges.top) top = between(top + delta.y, 0, bottom - MIN_HEIGHT)
  if (edges.bottom) bottom = between(bottom + delta.y, top + MIN_HEIGHT, viewport.height)
  return { x: left, y: top, width: right - left, height: bottom - top }
}

const GROW: Readonly<Record<string, Size>> = {
  ArrowLeft: { width: -NUDGE_STEP, height: 0 },
  ArrowRight: { width: NUDGE_STEP, height: 0 },
  ArrowUp: { width: 0, height: -NUDGE_STEP },
  ArrowDown: { width: 0, height: NUDGE_STEP },
}

export function grow(frame: Frame, key: string, viewport: Viewport): Frame | null {
  const delta = Object.hasOwn(GROW, key) ? GROW[key] : undefined
  if (delta === undefined) return null
  return resizeFrom(
    frame,
    { left: false, top: false, right: true, bottom: true },
    { x: delta.width, y: delta.height },
    viewport,
  )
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

export function parseStoredSize(raw: string | null): Size | null {
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { width, height } = value as { width?: unknown; height?: unknown }
    return typeof width === 'number' &&
      Number.isFinite(width) &&
      width > 0 &&
      typeof height === 'number' &&
      Number.isFinite(height) &&
      height > 0
      ? { width, height }
      : null
  } catch {
    return null
  }
}

export function readSize(): Size | null {
  try {
    return parseStoredSize(localStorage.getItem(SIZE_KEY))
  } catch {
    return null
  }
}

export function writeSize(size: Size): void {
  try {
    localStorage.setItem(SIZE_KEY, JSON.stringify(size))
  } catch {
    return
  }
}

import { describe, expect, it } from 'vitest'
import {
  clampPosition,
  defaultPosition,
  dragTo,
  grow,
  MIN_HEIGHT,
  MIN_WIDTH,
  NUDGE_STEP,
  nudge,
  parseStoredPosition,
  parseStoredSize,
  resizeFrom,
  windowSize,
} from './window-position'

const viewport = { width: 1200, height: 800 }
const size = windowSize(viewport)

describe('window position', () => {
  it('stops a drag at every edge of the viewport', () => {
    const grab = { x: 10, y: 10 }
    expect(dragTo({ x: -500, y: -500 }, grab, size, viewport)).toEqual({ x: 0, y: 0 })
    expect(dragTo({ x: 9000, y: 9000 }, grab, size, viewport)).toEqual({
      x: viewport.width - size.width,
      y: viewport.height - size.height,
    })
    expect(dragTo({ x: 310, y: 210 }, grab, size, viewport)).toEqual({ x: 300, y: 200 })
  })

  it('pulls the window back in when the viewport shrinks, and shrinks it with a tiny viewport', () => {
    const small = { width: 500, height: 400 }
    const fitted = windowSize(small)
    expect(fitted).toEqual({ width: 380, height: 400 })
    expect(clampPosition({ x: 800, y: 600 }, fitted, small)).toEqual({ x: 120, y: 0 })
    const tiny = { width: 300, height: 300 }
    expect(windowSize(tiny)).toEqual({ width: 300, height: 300 })
    expect(clampPosition({ x: 50, y: 50 }, windowSize(tiny), tiny)).toEqual({ x: 0, y: 0 })
  })

  it('moves by 16 px with the arrows, never past an edge, and ignores every other key', () => {
    expect(nudge({ x: 100, y: 100 }, 'ArrowRight', size, viewport)).toEqual({
      x: 100 + NUDGE_STEP,
      y: 100,
    })
    expect(nudge({ x: 100, y: 100 }, 'ArrowUp', size, viewport)).toEqual({
      x: 100,
      y: 100 - NUDGE_STEP,
    })
    expect(nudge({ x: 5, y: 0 }, 'ArrowLeft', size, viewport)).toEqual({ x: 0, y: 0 })
    expect(nudge({ x: 0, y: 0 }, 'ArrowUp', size, viewport)).toEqual({ x: 0, y: 0 })
    const far = { x: viewport.width - size.width, y: viewport.height - size.height }
    expect(nudge(far, 'ArrowDown', size, viewport)).toEqual(far)
    expect(nudge(far, 'Enter', size, viewport)).toBeNull()
    expect(nudge(far, 'constructor', size, viewport)).toBeNull()
  })

  it('starts bottom-right inside the viewport', () => {
    const start = defaultPosition(size, viewport)
    expect(start.x + size.width).toBeLessThanOrEqual(viewport.width)
    expect(start.y + size.height).toBeLessThanOrEqual(viewport.height)
    expect(start.x).toBeGreaterThan(viewport.width / 2)
  })

  it('ignores a stored position that is not two finite numbers', () => {
    expect(parseStoredPosition('{"x":10,"y":20}')).toEqual({ x: 10, y: 20 })
    expect(parseStoredPosition(null)).toBeNull()
    expect(parseStoredPosition('nope')).toBeNull()
    expect(parseStoredPosition('{"x":"10","y":20}')).toBeNull()
    expect(parseStoredPosition('{"x":10}')).toBeNull()
    expect(parseStoredPosition('{"x":1e999,"y":0}')).toBeNull()
    expect(parseStoredPosition('[1,2]')).toBeNull()
  })

  it('resizes from any edge but never below the minimum nor past the viewport', () => {
    const start = { x: 400, y: 200, width: 380, height: 520 }
    const none = { left: false, right: false, top: false, bottom: false }
    expect(resizeFrom(start, { ...none, left: true }, { x: -100, y: 0 }, viewport)).toEqual({
      x: 300,
      y: 200,
      width: 480,
      height: 520,
    })
    const shrunk = resizeFrom(
      start,
      { ...none, top: true, left: true },
      { x: 900, y: 900 },
      viewport,
    )
    expect(shrunk).toEqual({
      x: 400 + 380 - MIN_WIDTH,
      y: 200 + 520 - MIN_HEIGHT,
      width: MIN_WIDTH,
      height: MIN_HEIGHT,
    })
    const stretched = resizeFrom(
      start,
      { ...none, right: true, bottom: true },
      { x: 5000, y: 5000 },
      viewport,
    )
    expect(stretched.x + stretched.width).toBe(viewport.width)
    expect(stretched.y + stretched.height).toBe(viewport.height)
    expect(resizeFrom(start, { ...none, left: true }, { x: -9000, y: 0 }, viewport).x).toBe(0)
  })

  it('grows with shift and the arrows, keeping the window inside, and ignores other keys', () => {
    const frame = { x: 0, y: 0, width: 400, height: 500 }
    expect(grow(frame, 'ArrowRight', viewport)?.width).toBe(416)
    expect(grow({ ...frame, width: MIN_WIDTH }, 'ArrowLeft', viewport)?.width).toBe(MIN_WIDTH)
    expect(grow(frame, 'Enter', viewport)).toBeNull()
  })

  it('keeps a remembered size within the viewport and refuses a broken one', () => {
    expect(windowSize(viewport, { width: 5000, height: 100 })).toEqual({
      width: viewport.width,
      height: MIN_HEIGHT,
    })
    expect(parseStoredSize('{"width":500,"height":600}')).toEqual({ width: 500, height: 600 })
    expect(parseStoredSize('{"width":-1,"height":600}')).toBeNull()
    expect(parseStoredSize('{"width":500}')).toBeNull()
  })
})

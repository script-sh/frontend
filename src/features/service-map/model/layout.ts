import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'

export type Placed = { x: number; y: number }

type Body = { id: string; x: number; y: number }

const TICKS = 320
const PADDING = 56
const MAX_STRETCH = 2.5

function seeded(): () => number {
  let state = 1
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

export function layoutGraph(
  ids: readonly string[],
  links: readonly { source: string; target: string }[],
  width: number,
  height: number,
): Map<string, Placed> {
  const bodies: Body[] = ids.map((id, index) => {
    const angle = (2 * Math.PI * index) / Math.max(ids.length, 1)
    return {
      id,
      x: width / 2 + Math.cos(angle) * width * 0.3,
      y: height / 2 + Math.sin(angle) * height * 0.3,
    }
  })
  const known = new Set(ids)
  const usable = links
    .filter((link) => known.has(link.source) && known.has(link.target))
    .map((link) => ({ source: link.source, target: link.target }))
  const simulation = forceSimulation(bodies)
    .randomSource(seeded())
    .force(
      'link',
      forceLink<Body, { source: string; target: string }>(usable)
        .id((body) => body.id)
        .distance(120)
        .strength(0.6),
    )
    .force('charge', forceManyBody().strength(-380))
    .force('collide', forceCollide(40))
    .force('x', forceX(width / 2).strength(0.06))
    .force('y', forceY(height / 2).strength(0.09))
    .stop()
  simulation.tick(TICKS)
  return fitted(bodies, width, height)
}

function fitted(bodies: readonly Body[], width: number, height: number): Map<string, Placed> {
  const placed = new Map<string, Placed>()
  if (bodies.length === 0) return placed
  const xs = bodies.map((body) => body.x)
  const ys = bodies.map((body) => body.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const spanX = Math.max(...xs) - minX
  const spanY = Math.max(...ys) - minY
  const scale = Math.min(
    spanX > 0 ? (width - 2 * PADDING) / spanX : Number.POSITIVE_INFINITY,
    spanY > 0 ? (height - 2 * PADDING) / spanY : Number.POSITIVE_INFINITY,
    MAX_STRETCH,
  )
  const offsetX = (width - spanX * scale) / 2 - minX * scale
  const offsetY = (height - spanY * scale) / 2 - minY * scale
  for (const body of bodies) {
    placed.set(body.id, { x: body.x * scale + offsetX, y: body.y * scale + offsetY })
  }
  return placed
}

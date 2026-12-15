import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'

export type Placed = { x: number; y: number }

type Body = { id: string; x: number; y: number }

const TICKS = 320
const PADDING = 56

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
        .distance(150)
        .strength(0.6),
    )
    .force('charge', forceManyBody().strength(-520))
    .force('collide', forceCollide(46))
    .force('x', forceX(width / 2).strength(0.06))
    .force('y', forceY(height / 2).strength(0.09))
    .stop()
  simulation.tick(TICKS)
  const placed = new Map<string, Placed>()
  for (const body of bodies) {
    placed.set(body.id, {
      x: Math.min(width - PADDING, Math.max(PADDING, body.x)),
      y: Math.min(height - PADDING, Math.max(PADDING, body.y)),
    })
  }
  return placed
}

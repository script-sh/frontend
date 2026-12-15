import { describe, expect, it } from 'vitest'
import { layoutGraph } from './layout'

const IDS = ['web', 'api', 'db', 'cache', 'internet:443', 'lonely']
const LINKS = [
  { source: 'internet:443', target: 'web' },
  { source: 'web', target: 'api' },
  { source: 'api', target: 'db' },
  { source: 'api', target: 'cache' },
]

describe('layoutGraph', () => {
  it('gives the same picture for the same graph, so a refetch does not shuffle the map', () => {
    const first = layoutGraph(IDS, LINKS, 1000, 600)
    const second = layoutGraph(IDS, LINKS, 1000, 600)
    expect([...first]).toEqual([...second])
  })

  it('keeps every node inside the frame and never on top of another', () => {
    const placed = [...layoutGraph(IDS, LINKS, 1000, 600).values()]
    for (const point of placed) {
      expect(point.x).toBeGreaterThanOrEqual(0)
      expect(point.x).toBeLessThanOrEqual(1000)
      expect(point.y).toBeGreaterThanOrEqual(0)
      expect(point.y).toBeLessThanOrEqual(600)
    }
    for (const [i, a] of placed.entries()) {
      for (const b of placed.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(25)
      }
    }
  })

  it('ignores an edge to a node that is not in the graph instead of throwing', () => {
    const placed = layoutGraph(['a', 'b'], [{ source: 'a', target: 'ghost' }], 800, 500)
    expect(placed.size).toBe(2)
  })

  it('draws an empty graph as nothing', () => {
    expect(layoutGraph([], [], 800, 500).size).toBe(0)
  })
})

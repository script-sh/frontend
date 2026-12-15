import { describe, expect, it } from 'vitest'
import {
  directChildren,
  formatBytes,
  mountFor,
  priorityTone,
  searchLines,
  shareOf,
} from './results'

describe('disk drill-down', () => {
  const entries = [
    { path: '/var', bytes: 900 },
    { path: '/var/log', bytes: 600 },
    { path: '/var/log/nginx', bytes: 500 },
    { path: '/var/lib', bytes: 200 },
    { path: '/variant', bytes: 5 },
  ]

  it('lists only the direct children of the asked path, biggest first', () => {
    expect(directChildren(entries, '/var').map((entry) => entry.path)).toEqual([
      '/var/log',
      '/var/lib',
    ])
  })

  it('treats the root as a path whose children have one segment', () => {
    expect(directChildren([{ path: '/', bytes: 9 }, ...entries], '/').map((e) => e.path)).toEqual([
      '/var',
      '/variant',
    ])
  })

  it('finds the longest reported mount that holds a path, never a name that only starts alike', () => {
    expect(mountFor('/data/x', ['/', '/data', '/dat'])).toBe('/data')
    expect(mountFor('/database', ['/data'])).toBeNull()
  })
})

describe('log lines', () => {
  it('colour errors and warnings and leave the rest plain', () => {
    expect([3, 2, 4, 6].map(priorityTone)).toEqual(['danger', 'danger', 'attention', 'neutral'])
  })

  it('search the message only, ignoring case, and keep everything for an empty box', () => {
    const lines = [
      { time: '', priority: 3, message: 'Connection REFUSED' },
      { time: 'refused', priority: 6, message: 'started' },
    ]
    expect(searchLines(lines, 'refused')).toHaveLength(1)
    expect(searchLines(lines, '  ')).toHaveLength(2)
  })
})

describe('bars and sizes', () => {
  it('never draw a non-zero value as nothing', () => {
    expect([shareOf(1, 1000), shareOf(0, 1000), shareOf(1000, 1000), shareOf(5, 0)]).toEqual([
      1, 0, 100, 0,
    ])
  })

  it('print sizes in binary units', () => {
    expect([formatBytes(512), formatBytes(1536), formatBytes(5 * 1024 ** 3)]).toEqual([
      '512 B',
      '1.5 KB',
      '5.0 GB',
    ])
  })
})

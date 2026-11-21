'use client'

import { useEffect, useRef, useState } from 'react'

export const ARRIVAL_MS = 3200

export function arrivedIndices(
  before: readonly string[],
  after: readonly string[],
): ReadonlySet<number> {
  const left = new Map<string, number>()
  for (const hash of before) left.set(hash, (left.get(hash) ?? 0) + 1)
  const arrived = new Set<number>()
  after.forEach((hash, index) => {
    const count = left.get(hash) ?? 0
    if (count > 0) left.set(hash, count - 1)
    else arrived.add(index)
  })
  return arrived
}

type Seen = { versionId: string; hashes: readonly string[] }
type Arrival = { versionId: string; arrived: ReadonlySet<number> }

const NONE: ReadonlySet<number> = new Set()

export function useArrivals(
  versionId: string | undefined,
  hashes: readonly string[],
): { arrived: ReadonlySet<number>; bumped: boolean } {
  const seen = useRef<Seen | null>(null)
  const [arrival, setArrival] = useState<Arrival | null>(null)
  const key = hashes.join(',')

  useEffect(() => {
    if (versionId === undefined) return
    const previous = seen.current
    if (previous?.versionId === versionId) return
    const now = key === '' ? [] : key.split(',')
    seen.current = { versionId, hashes: now }
    if (previous !== null) setArrival({ versionId, arrived: arrivedIndices(previous.hashes, now) })
  }, [versionId, key])

  useEffect(() => {
    if (arrival === null) return
    const timer = setTimeout(() => setArrival(null), ARRIVAL_MS)
    return () => clearTimeout(timer)
  }, [arrival])

  const current = arrival !== null && arrival.versionId === versionId
  return { arrived: current ? arrival.arrived : NONE, bumped: current }
}

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type BoardLayout, defaultLayout, reconcile, type WidgetPlacement } from './board-layout'

export type LayoutStore = {
  read: (key: string) => unknown
  write: (key: string, layout: BoardLayout) => void
  clear: (key: string) => void
}

export const browserLayoutStore: LayoutStore = {
  read(key) {
    try {
      const raw = window.localStorage.getItem(key)
      return raw === null ? null : JSON.parse(raw)
    } catch {
      return null
    }
  },
  write(key, layout) {
    try {
      window.localStorage.setItem(key, JSON.stringify(layout))
    } catch {}
  },
  clear(key) {
    try {
      window.localStorage.removeItem(key)
    } catch {}
  },
}

export type BoardLayoutState = {
  layout: BoardLayout
  change: (next: (layout: BoardLayout) => BoardLayout) => void
  reset: () => void
}

export function useBoardLayout(
  storageKey: string | null,
  placements: readonly WidgetPlacement[],
  store: LayoutStore = browserLayoutStore,
): BoardLayoutState {
  const signature = placements
    .map((p) => [p.id, p.defaultSpan, p.minSpan, p.defaultHeight, p.defaultHidden].join(':'))
    .join('|')
  const cache = useRef({ signature, placements })
  if (cache.current.signature !== signature) cache.current = { signature, placements }
  const stable = cache.current.placements
  const initial = useMemo(() => defaultLayout(stable), [stable])
  const [layout, setLayout] = useState<BoardLayout>(initial)

  useEffect(() => {
    setLayout(storageKey === null ? initial : reconcile(store.read(storageKey), stable))
  }, [storageKey, stable, initial, store])

  const change = useCallback(
    (next: (layout: BoardLayout) => BoardLayout) => {
      setLayout((current) => {
        const updated = next(current)
        if (storageKey !== null && updated !== current) store.write(storageKey, updated)
        return updated
      })
    },
    [storageKey, store],
  )

  const reset = useCallback(() => {
    if (storageKey !== null) store.clear(storageKey)
    setLayout(initial)
  }, [storageKey, store, initial])

  return { layout, change, reset }
}

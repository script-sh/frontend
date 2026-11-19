'use client'

import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import type { HeldPart } from './chat-parts'
import { isPinned } from './scroll-pin'

export type FollowBottom = {
  pinned: boolean
  unseen: boolean
  onScroll: () => void
  jump: () => void
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

export function useFollowBottom(
  scroller: RefObject<HTMLDivElement | null>,
  parts: readonly HeldPart[],
  resetKey: string | null,
  working: boolean,
): FollowBottom {
  const [pinned, setPinned] = useState(true)
  const [unseen, setUnseen] = useState(false)
  const pinnedRef = useRef(true)
  const lastSeq = useRef<number | null>(null)
  const keyRef = useRef(resetKey)
  const newest = parts[parts.length - 1]
  const newestSeq = newest?.seq ?? null
  const newestIsPerson = newest?.role === 'person'

  const settle = useCallback((next: boolean): void => {
    pinnedRef.current = next
    setPinned(next)
    if (next) setUnseen(false)
  }, [])

  const toBottom = useCallback((): void => {
    const element = scroller.current
    if (element) element.scrollTop = element.scrollHeight
  }, [scroller])

  useEffect(() => {
    const keyChanged = keyRef.current !== resetKey
    keyRef.current = resetKey
    if (keyChanged) {
      lastSeq.current = null
      settle(true)
    }
    if (newestSeq === null || newestSeq === lastSeq.current) return
    lastSeq.current = newestSeq
    if (newestIsPerson) {
      settle(true)
      toBottom()
    } else if (pinnedRef.current) {
      toBottom()
    } else {
      setUnseen(true)
    }
  }, [newestSeq, newestIsPerson, resetKey, settle, toBottom])

  useEffect(() => {
    if (working && pinnedRef.current) toBottom()
  }, [working, toBottom])

  const onScroll = useCallback((): void => {
    const element = scroller.current
    if (element) settle(isPinned(element))
  }, [scroller, settle])

  const jump = useCallback((): void => {
    const element = scroller.current
    if (!element) return
    settle(true)
    const top = element.scrollHeight
    if (typeof element.scrollTo === 'function') {
      element.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    } else {
      element.scrollTop = top
    }
  }, [scroller, settle])

  return { pinned, unseen, onScroll, jump }
}

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'sh:sidebar'
const HIDDEN = 'hidden'
const PEEK_CLOSE_DELAY_MS = 250
const POPPER_SELECTOR = '[data-radix-popper-content-wrapper]'

export type SidebarState = {
  docked: boolean
  animated: boolean
  peeking: boolean
  hide: () => void
  show: () => void
  toggle: () => void
  startPeek: () => void
  endPeek: () => void
}

function readDocked(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== HIDDEN
  } catch {
    return true
  }
}

function writeDocked(docked: boolean): void {
  try {
    if (docked) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, HIDDEN)
  } catch {}
}

export function isToggleShortcut(
  event: Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>,
): boolean {
  const modifier = event.metaKey || event.ctrlKey
  const backslash = event.code === 'Backslash' || event.key === '\\'
  return modifier && backslash && !event.altKey && !event.shiftKey
}

export function useSidebar(): SidebarState {
  const [docked, setDocked] = useState(true)
  const [peeking, setPeeking] = useState(false)
  const [animated, setAnimated] = useState(false)
  const closeTimer = useRef<number | null>(null)

  useEffect(() => {
    setDocked(readDocked())
    let second = 0
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setAnimated(true))
    })
    return () => {
      window.cancelAnimationFrame(first)
      window.cancelAnimationFrame(second)
    }
  }, [])

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    closeTimer.current = null
  }, [])

  const apply = useCallback(
    (next: boolean) => {
      cancelClose()
      setDocked(next)
      setPeeking(false)
      writeDocked(next)
    },
    [cancelClose],
  )

  const hide = useCallback(() => apply(false), [apply])
  const show = useCallback(() => apply(true), [apply])
  const toggle = useCallback(() => apply(!readDocked()), [apply])

  const startPeek = useCallback(() => {
    cancelClose()
    setPeeking(true)
  }, [cancelClose])

  const endPeek = useCallback(() => {
    cancelClose()
    const attempt = () => {
      if (document.querySelector(POPPER_SELECTOR) !== null) {
        closeTimer.current = window.setTimeout(attempt, PEEK_CLOSE_DELAY_MS)
        return
      }
      closeTimer.current = null
      setPeeking(false)
    }
    closeTimer.current = window.setTimeout(attempt, PEEK_CLOSE_DELAY_MS)
  }, [cancelClose])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isToggleShortcut(event)) return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])

  useEffect(() => cancelClose, [cancelClose])

  return { docked, animated, peeking: !docked && peeking, hide, show, toggle, startPeek, endPeek }
}

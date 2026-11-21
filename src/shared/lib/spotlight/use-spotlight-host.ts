'use client'

import { useEffect } from 'react'
import { awaitSpotlight, SPOTLIGHT_CLASS, SPOTLIGHT_SHOW_MS, subscribeSpotlight } from './spotlight'

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useSpotlightHost(): void {
  useEffect(() => {
    let cancel: () => void = () => {}
    let shown: { element: HTMLElement; timer: ReturnType<typeof setTimeout> } | null = null
    const clear = () => {
      if (shown === null) return
      clearTimeout(shown.timer)
      shown.element.classList.remove(SPOTLIGHT_CLASS)
      shown = null
    }
    const reveal = (element: HTMLElement) => {
      clear()
      element.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
      element.classList.add(SPOTLIGHT_CLASS)
      shown = { element, timer: setTimeout(clear, SPOTLIGHT_SHOW_MS) }
    }
    const unsubscribe = subscribeSpotlight((request) => {
      cancel()
      cancel = awaitSpotlight(
        { root: document.body, pathname: () => window.location.pathname, reveal },
        request,
      )
    })
    return () => {
      unsubscribe()
      cancel()
      clear()
    }
  }, [])
}

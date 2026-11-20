'use client'

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import {
  clampPosition,
  defaultPosition,
  dragTo,
  nudge,
  type Position,
  readPosition,
  type Size,
  type Viewport,
  windowSize,
  writePosition,
} from './window-position'

export type WindowFrame = {
  position: Position
  size: Size
  handle: {
    onPointerDown(event: PointerEvent<HTMLElement>): void
    onPointerMove(event: PointerEvent<HTMLElement>): void
    onPointerUp(event: PointerEvent<HTMLElement>): void
    onPointerCancel(): void
    onKeyDown(event: KeyboardEvent<HTMLElement>): void
  }
}

const currentViewport = (): Viewport => ({ width: window.innerWidth, height: window.innerHeight })

export function useWindowPosition(): WindowFrame {
  const [viewport, setViewport] = useState<Viewport>(currentViewport)
  const [stored, setStored] = useState<Position | null>(readPosition)
  const grab = useRef<Position | null>(null)

  useEffect(() => {
    const onResize = () => setViewport(currentViewport())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const size = windowSize(viewport)
  const position = clampPosition(stored ?? defaultPosition(size, viewport), size, viewport)

  const handle: WindowFrame['handle'] = {
    onPointerDown(event) {
      if (event.button !== 0 || (event.target as HTMLElement).closest('[data-no-drag]') !== null)
        return
      grab.current = { x: event.clientX - position.x, y: event.clientY - position.y }
      event.currentTarget.setPointerCapture?.(event.pointerId)
    },
    onPointerMove(event) {
      if (grab.current === null) return
      setStored(dragTo({ x: event.clientX, y: event.clientY }, grab.current, size, viewport))
    },
    onPointerUp(event) {
      if (grab.current === null) return
      const next = dragTo({ x: event.clientX, y: event.clientY }, grab.current, size, viewport)
      grab.current = null
      setStored(next)
      writePosition(next)
    },
    onPointerCancel() {
      if (grab.current === null) return
      grab.current = null
      writePosition(position)
    },
    onKeyDown(event) {
      if (event.target !== event.currentTarget) return
      const next = nudge(position, event.key, size, viewport)
      if (next === null) return
      event.preventDefault()
      setStored(next)
      writePosition(next)
    },
  }

  return { position, size, handle }
}

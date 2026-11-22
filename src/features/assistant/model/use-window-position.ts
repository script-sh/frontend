'use client'

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import {
  clampPosition,
  defaultPosition,
  dragTo,
  type Edges,
  type Frame,
  grow,
  nudge,
  type Position,
  readPosition,
  readSize,
  resizeFrom,
  type Size,
  type Viewport,
  windowSize,
  writePosition,
  writeSize,
} from './window-position'

type PointerHandlers = {
  onPointerDown(event: PointerEvent<HTMLElement>): void
  onPointerMove(event: PointerEvent<HTMLElement>): void
  onPointerUp(event: PointerEvent<HTMLElement>): void
  onPointerCancel(): void
}

export type WindowFrame = {
  position: Position
  size: Size
  resizing: boolean
  handle: PointerHandlers & { onKeyDown(event: KeyboardEvent<HTMLElement>): void }
  resizer(edges: Edges): PointerHandlers
}

type Resize = { edges: Edges; start: Frame; pointer: Position }

const currentViewport = (): Viewport => ({ width: window.innerWidth, height: window.innerHeight })

export function useWindowPosition(): WindowFrame {
  const [viewport, setViewport] = useState<Viewport>(currentViewport)
  const [stored, setStored] = useState<Position | null>(readPosition)
  const [preferred, setPreferred] = useState<Size | null>(readSize)
  const [resizing, setResizing] = useState(false)
  const grab = useRef<Position | null>(null)
  const resize = useRef<Resize | null>(null)

  useEffect(() => {
    const onResize = () => setViewport(currentViewport())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const size = windowSize(viewport, preferred ?? undefined)
  const position = clampPosition(stored ?? defaultPosition(size, viewport), size, viewport)

  const apply = (frame: Frame, persist: boolean) => {
    const nextPosition = { x: frame.x, y: frame.y }
    const nextSize = { width: frame.width, height: frame.height }
    setStored(nextPosition)
    setPreferred(nextSize)
    if (persist) {
      writePosition(nextPosition)
      writeSize(nextSize)
    }
  }

  const handle: WindowFrame['handle'] = {
    onPointerDown(event) {
      const target = event.target as HTMLElement
      if (event.button !== 0 || !event.currentTarget.contains(target)) return
      if (target.closest('[data-no-drag]') !== null) return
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
      if (event.shiftKey) {
        const resized = grow({ ...position, ...size }, event.key, viewport)
        if (resized === null) return
        event.preventDefault()
        apply(resized, true)
        return
      }
      const next = nudge(position, event.key, size, viewport)
      if (next === null) return
      event.preventDefault()
      setStored(next)
      writePosition(next)
    },
  }

  const resizer = (edges: Edges): PointerHandlers => {
    const frameAt = (event: PointerEvent<HTMLElement>): Frame | null => {
      const active = resize.current
      if (active === null) return null
      return resizeFrom(
        active.start,
        active.edges,
        { x: event.clientX - active.pointer.x, y: event.clientY - active.pointer.y },
        viewport,
      )
    }
    return {
      onPointerDown(event) {
        if (event.button !== 0) return
        event.preventDefault()
        event.stopPropagation()
        resize.current = {
          edges,
          start: { ...position, ...size },
          pointer: { x: event.clientX, y: event.clientY },
        }
        setResizing(true)
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event) {
        const next = frameAt(event)
        if (next !== null) apply(next, false)
      },
      onPointerUp(event) {
        const next = frameAt(event)
        resize.current = null
        setResizing(false)
        if (next !== null) apply(next, true)
      },
      onPointerCancel() {
        if (resize.current === null) return
        resize.current = null
        setResizing(false)
        writePosition(position)
        writeSize(size)
      },
    }
  }

  return { position, size, resizing, handle, resizer }
}

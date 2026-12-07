'use client'

import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'

const GAP = 16
const EDGE = 16
const ARROW = 12

type Placement = { left: number; top: number; arrow: number }

function place(anchor: HTMLElement, card: HTMLElement, align: 'center' | 'end'): Placement {
  const rect = anchor.getBoundingClientRect()
  const height = card.offsetHeight
  const wanted = align === 'center' ? rect.top + rect.height / 2 - height / 2 : rect.bottom - height
  const top = Math.max(EDGE, Math.min(wanted, window.innerHeight - height - EDGE))
  const centre = rect.top + rect.height / 2 - top
  const arrow = Math.max(ARROW, Math.min(centre, height - ARROW))
  return { left: rect.right + GAP, top, arrow }
}

const FOCUSABLE = 'a[href], button:not([aria-disabled="true"]), [tabindex]:not([tabindex="-1"])'

export function trapTab(event: KeyboardEvent<HTMLElement>): void {
  if (event.key !== 'Tab') return
  const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const first = focusable[0]
  const last = focusable.at(-1)
  if (first === undefined || last === undefined) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

export function useEscape(onEscape: () => void): void {
  const latest = useRef(onEscape)
  latest.current = onEscape
  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') latest.current()
    }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])
}

export function usePointerOutside(inside: () => (Element | null)[], onOutside: () => void): void {
  const latest = useRef({ inside, onOutside })
  latest.current = { inside, onOutside }
  useEffect(() => {
    const listener = (event: PointerEvent): void => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (latest.current.inside().some((element) => element?.contains(target))) return
      latest.current.onOutside()
    }
    document.addEventListener('pointerdown', listener)
    return () => document.removeEventListener('pointerdown', listener)
  }, [])
}

export function useReturnFocus(fallback: () => HTMLElement | null): void {
  const latest = useRef(fallback)
  latest.current = fallback
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      const target = previous?.isConnected ? previous : latest.current()
      target?.focus()
    }
  }, [])
}

export function AnchoredCard({
  anchor,
  align,
  cardRef,
  labelledBy,
  describedBy,
  className,
  children,
}: {
  anchor: HTMLElement | null
  align: 'center' | 'end'
  cardRef: RefObject<HTMLDivElement | null>
  labelledBy: string
  describedBy?: string
  className?: string
  children: ReactNode
}): ReactNode {
  const [placement, setPlacement] = useState<Placement | null>(null)

  useLayoutEffect(() => {
    const card = cardRef.current
    if (anchor === null || card === null) return
    const update = (): void => setPlacement(place(anchor, card, align))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(card)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [anchor, align, cardRef])

  return createPortal(
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={trapTab}
      className={cn(
        'fixed z-50 rounded-large border border-border-default bg-overlay text-body-medium shadow-[var(--shadow-floating-small)]',
        placement !== null && 'pop-in',
        className,
      )}
      style={{
        left: placement?.left ?? 0,
        top: placement?.top ?? 0,
        opacity: placement === null ? 0 : 1,
      }}
    >
      <span
        aria-hidden="true"
        className="-left-[7px] absolute size-3 rotate-45 border-border-default border-b border-l bg-overlay"
        style={{ top: (placement?.arrow ?? ARROW) - 6 }}
      />
      {children}
    </div>,
    document.body,
  )
}

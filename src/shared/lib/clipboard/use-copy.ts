'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { copyText } from './copy-text'

export type CopyState = 'idle' | 'copied' | 'failed'

export const COPIED_MS = 1500
export const FAILED_MS = 3000

export function useCopy(): { state: CopyState; copied: boolean; copy(text: string): void } {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const attempt = useRef(0)

  useEffect(
    () => () => {
      attempt.current += 1
      if (timer.current !== null) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback((text: string) => {
    attempt.current += 1
    const current = attempt.current
    void copyText(text).then((done) => {
      if (current !== attempt.current) return
      const next: CopyState = done ? 'copied' : 'failed'
      setState(next)
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = setTimeout(() => setState('idle'), done ? COPIED_MS : FAILED_MS)
    })
  }, [])

  return { state, copied: state === 'copied', copy }
}

'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { type CopyState, useCopy } from '@/shared/lib/clipboard/use-copy'
import { cn } from '@/shared/lib/cn'
import { IconAlert, IconCheck, IconCopy } from './icon'
import { VisuallyHidden } from './visually-hidden'

export type CopyTone = 'surface' | 'terminal'

export type CopyButtonProps = {
  value: string
  label: string
  tone?: CopyTone
  feedbackSide?: 'start' | 'end'
  className?: string
}

const TONE_CLASSES: Record<CopyTone, Record<CopyState, string>> = {
  surface: {
    idle: 'text-fg-muted hover:text-fg-default',
    copied: 'text-fg-success',
    failed: 'text-fg-danger',
  },
  terminal: {
    idle: 'text-[var(--terminal-mutedColor)] hover:text-[var(--terminal-fgColor)]',
    copied: 'text-[var(--terminal-promptColor)]',
    failed: 'text-fg-danger',
  },
}

const HOVER_CLASSES: Record<CopyTone, string> = {
  surface: 'hover:bg-[var(--button-invisible-bgColor-hover)]',
  terminal: 'hover:bg-[var(--terminal-borderColor)]',
}

function StateIcon({ state }: { state: CopyState }): ReactNode {
  if (state === 'copied') return <IconCheck />
  if (state === 'failed') return <IconAlert />
  return <IconCopy />
}

export function CopyButton({
  value,
  label,
  tone = 'surface',
  feedbackSide = 'start',
  className,
}: CopyButtonProps): ReactNode {
  const t = useTranslations('common.copy')
  const { state, copy } = useCopy()
  const message = state === 'idle' ? '' : t(state)

  return (
    <span className={cn('relative inline-flex shrink-0 font-sans', className)}>
      <button
        type="button"
        aria-label={label}
        data-copy-state={state}
        onClick={() => copy(value)}
        className={cn(
          'inline-flex size-[var(--control-small-size)] items-center justify-center rounded-control',
          'transition-colors duration-[var(--duration-fast)] ease-[var(--easing)]',
          TONE_CLASSES[tone][state],
          HOVER_CLASSES[tone],
        )}
      >
        <StateIcon state={state} />
      </button>
      {state === 'idle' ? null : (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 whitespace-nowrap rounded-medium border border-border-default bg-overlay px-2 py-0.5 text-body-small shadow-[var(--shadow-floating-small)]',
            feedbackSide === 'start' ? 'right-full mr-1' : 'left-full ml-1',
            state === 'failed' ? 'text-fg-danger' : 'text-fg-default',
          )}
        >
          {message}
        </span>
      )}
      <VisuallyHidden role="status" aria-live="polite">
        {message}
      </VisuallyHidden>
    </span>
  )
}

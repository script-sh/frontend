'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconClose, IconStop } from '@/shared/ui/icon'
import { Spinner } from '@/shared/ui/spinner'
import { VisuallyHidden } from '@/shared/ui/visually-hidden'
import { dictationCopy } from '../model/dictation-errors'
import { useCountdown } from '../model/use-countdown'
import type { DictationHandle } from '../model/use-dictation'

export const WARNING_SECONDS = 10

export type DictationNotice = 'inserted' | 'truncated' | null

export function isBusy(phase: DictationHandle['phase']): boolean {
  return phase === 'starting' || phase === 'recording' || phase === 'uploading'
}

export function clock(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const SMALL_ACTION =
  'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 transition-colors duration-[var(--duration-fast)] ease-[var(--easing)]'

export function DictationControls({
  dictation,
  maxSeconds,
}: {
  dictation: DictationHandle
  maxSeconds: number
}): ReactNode {
  const t = useTranslations('assistant.dictation')
  const { phase, cancel } = dictation
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') cancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [cancel])
  if (phase === 'recording') {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <span className="dictation-dot" aria-hidden="true" />
        <span className="text-body-small text-fg-muted tabular-nums">
          {t('timer', { elapsed: clock(dictation.elapsedMs), max: clock(maxSeconds * 1000) })}
        </span>
        <button
          type="button"
          aria-label={t('stop')}
          onClick={dictation.stop}
          className={`${SMALL_ACTION} bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)] hover:bg-[var(--button-primary-bgColor-hover)]`}
        >
          <IconStop />
        </button>
        <button
          type="button"
          aria-label={t('cancel')}
          onClick={dictation.cancel}
          className={`${SMALL_ACTION} bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default`}
        >
          <IconClose />
        </button>
      </div>
    )
  }
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Spinner />
      <span className="text-body-small text-fg-muted">
        {t(phase === 'starting' ? 'starting' : 'transcribing')}
      </span>
      <button
        type="button"
        aria-label={t(phase === 'starting' ? 'cancel' : 'cancelUpload')}
        onClick={dictation.cancel}
        className={`${SMALL_ACTION} bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default`}
      >
        <IconClose />
      </button>
    </div>
  )
}

export function DictationFailure({ dictation }: { dictation: DictationHandle }): ReactNode {
  const t = useTranslations('assistant.dictation')
  const left = useCountdown(dictation.error?.retryAfterSeconds ?? null)
  if (dictation.phase !== 'failed' || dictation.error === null) return null
  const copy = dictationCopy(dictation.error)
  const sentence = translateKey(t, copy.key, { seconds: String(left) })
  return (
    <Flash tone="warning">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{sentence}</span>
        <div className="flex items-center gap-2">
          {dictation.retryable ? (
            <Button size="small" disabled={left > 0} onClick={dictation.retry}>
              {left > 0 ? t('retryIn', { seconds: left }) : t('retry')}
            </Button>
          ) : null}
          <Button size="small" variant="invisible" onClick={dictation.cancel}>
            {t('dismiss')}
          </Button>
        </div>
      </div>
    </Flash>
  )
}

export function DictationAnnouncer({
  dictation,
  maxSeconds,
  notice,
}: {
  dictation: DictationHandle
  maxSeconds: number
  notice: DictationNotice
}): ReactNode {
  const t = useTranslations('assistant.dictation')
  const left = useCountdown(dictation.error?.retryAfterSeconds ?? null)
  const nearEnd = dictation.elapsedMs >= (maxSeconds - WARNING_SECONDS) * 1000
  let message = ''
  if (dictation.phase === 'recording') message = nearEnd ? t('tenSeconds') : t('recording')
  else if (dictation.phase === 'uploading') message = t('transcribing')
  else if (dictation.phase === 'failed' && dictation.error !== null) {
    message = translateKey(t, dictationCopy(dictation.error).key, { seconds: String(left) })
  } else if (notice !== null) message = t(notice)
  return (
    <VisuallyHidden role="status" aria-live="polite">
      {message}
    </VisuallyHidden>
  )
}

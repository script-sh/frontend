'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postTranscription } from '../api/assistant'
import { type DictationError, deviceErrorCode, dictationCopy } from './dictation-errors'
import { openRecording, type Recording, recordingMime } from './recorder'

export const MIN_CLIP_MS = 500
const TICK_MS = 200

export type DictationPhase = 'idle' | 'starting' | 'recording' | 'uploading' | 'failed'

export type DictationHandle = {
  phase: DictationPhase
  elapsedMs: number
  error: DictationError | null
  retryable: boolean
  start: () => void
  stop: () => void
  cancel: () => void
  retry: () => void
}

export type DictationOptions = { maxSeconds: number; onText: (text: string) => void }

function errorOf(cause: unknown): DictationError {
  if (ApiError.is(cause)) return { code: cause.code, retryAfterSeconds: cause.retryAfterSeconds }
  return { code: 'network', retryAfterSeconds: null }
}

export function useDictation(workspaceId: string, options: DictationOptions): DictationHandle {
  const client = useQueryClient()
  const [phase, setPhaseState] = useState<DictationPhase>('idle')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [error, setError] = useState<DictationError | null>(null)
  const [retryable, setRetryable] = useState(false)

  const phaseRef = useRef<DictationPhase>('idle')
  const epochRef = useRef(0)
  const recordingRef = useRef<Recording | null>(null)
  const clipRef = useRef<Blob | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const optionsRef = useRef(options)
  optionsRef.current = options
  const workspaceRef = useRef(workspaceId)
  workspaceRef.current = workspaceId

  const setPhase = useCallback((next: DictationPhase): void => {
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  const stopTimer = useCallback((): void => {
    if (timerRef.current !== null) clearInterval(timerRef.current)
    timerRef.current = null
  }, [])

  const discard = useCallback((): void => {
    epochRef.current += 1
    stopTimer()
    abortRef.current?.abort()
    abortRef.current = null
    recordingRef.current?.cancel()
    recordingRef.current = null
    clipRef.current = null
  }, [stopTimer])

  const fail = useCallback(
    (failure: DictationError): void => {
      const copy = dictationCopy(failure)
      const keep = copy.retryable && clipRef.current !== null
      if (!keep) clipRef.current = null
      setError(failure)
      setRetryable(keep)
      setPhase('failed')
      if (copy.refetchState) {
        void client.invalidateQueries({ queryKey: queryKeys.assistant(workspaceRef.current) })
      }
    },
    [client, setPhase],
  )

  const upload = useCallback(
    async (clip: Blob): Promise<void> => {
      const epoch = epochRef.current
      const controller = new AbortController()
      abortRef.current = controller
      setError(null)
      setRetryable(false)
      setPhase('uploading')
      try {
        const result = await postTranscription(workspaceRef.current, clip, controller.signal)
        if (epoch !== epochRef.current) return
        clipRef.current = null
        abortRef.current = null
        if (result.text === '') {
          fail({ code: 'nothing_heard', retryAfterSeconds: null })
          return
        }
        setPhase('idle')
        optionsRef.current.onText(result.text)
      } catch (cause) {
        if (epoch !== epochRef.current) return
        abortRef.current = null
        fail(errorOf(cause))
      }
    },
    [fail, setPhase],
  )

  const stop = useCallback((): void => {
    const recording = recordingRef.current
    if (phaseRef.current !== 'recording' || recording === null) return
    const epoch = epochRef.current
    const lasted = Date.now() - recording.startedAt
    recordingRef.current = null
    stopTimer()
    setPhase('uploading')
    void recording.stop().then(
      (clip) => {
        if (epoch !== epochRef.current) return
        if (clip.size === 0 || lasted < MIN_CLIP_MS) {
          fail({ code: 'too_short', retryAfterSeconds: null })
          return
        }
        clipRef.current = clip
        void upload(clip)
      },
      () => {
        if (epoch !== epochRef.current) return
        fail({ code: 'recorder_failed', retryAfterSeconds: null })
      },
    )
  }, [fail, setPhase, stopTimer, upload])

  const start = useCallback((): void => {
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'failed') return
    discard()
    const epoch = epochRef.current
    setError(null)
    setRetryable(false)
    setElapsedMs(0)
    const mime = recordingMime()
    if (mime === null) {
      fail({ code: 'recorder_failed', retryAfterSeconds: null })
      return
    }
    setPhase('starting')
    openRecording(mime).then(
      (recording) => {
        if (epoch !== epochRef.current) {
          recording.cancel()
          return
        }
        recordingRef.current = recording
        setPhase('recording')
        timerRef.current = setInterval(() => {
          const elapsed = Date.now() - recording.startedAt
          setElapsedMs(elapsed)
          if (elapsed >= optionsRef.current.maxSeconds * 1000) stop()
        }, TICK_MS)
        void recording.ended.then(() => {
          if (epoch === epochRef.current) stop()
        })
      },
      (cause) => {
        if (epoch !== epochRef.current) return
        fail({ code: deviceErrorCode(cause), retryAfterSeconds: null })
      },
    )
  }, [discard, fail, setPhase, stop])

  const cancel = useCallback((): void => {
    discard()
    setError(null)
    setRetryable(false)
    setElapsedMs(0)
    setPhase('idle')
  }, [discard, setPhase])

  const retry = useCallback((): void => {
    const clip = clipRef.current
    if (phaseRef.current !== 'failed' || clip === null) return
    void upload(clip)
  }, [upload])

  const shownWorkspace = useRef(workspaceId)
  useEffect(() => {
    if (shownWorkspace.current === workspaceId) return
    shownWorkspace.current = workspaceId
    cancel()
  }, [workspaceId, cancel])

  useEffect(() => discard, [discard])

  return { phase, elapsedMs, error, retryable, start, stop, cancel, retry }
}

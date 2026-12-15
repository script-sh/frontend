'use client'

import { useEffect, useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { parseEventStream } from '@/shared/lib/http/event-stream'
import { type LiveSample, openLive, startLive } from '../api/live'
import { append, idAfter, parseSample } from './samples'

export type LiveStatus = 'off' | 'connecting' | 'live' | 'waiting' | 'limited' | 'unavailable'

const RENEW_MS = 60_000
const WAITING_MS = 12_000
const RETRY_MS: readonly number[] = [1_000, 2_000, 5_000, 10_000]

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    signal.addEventListener('abort', finish)
  })
}

function refusal(error: unknown): LiveStatus | null {
  if (!ApiError.is(error)) return null
  if (error.status === 429) return 'limited'
  if (error.status === 404 || error.status === 403 || error.status === 503) return 'unavailable'
  return null
}

export function useLive(
  machineId: string,
  enabled: boolean,
): {
  status: LiveStatus
  samples: LiveSample[]
} {
  const [status, setStatus] = useState<LiveStatus>('off')
  const [samples, setSamples] = useState<LiveSample[]>([])

  useEffect(() => {
    if (!enabled) {
      setStatus('off')
      setSamples([])
      return
    }
    const stop = new AbortController()
    const { signal } = stop
    let lastId: string | null = null
    let heard = false
    setStatus('connecting')
    setSamples([])

    const renew = async (): Promise<void> => {
      while (!signal.aborted) {
        if (document.visibilityState === 'visible') {
          try {
            await startLive(machineId)
          } catch (error) {
            const failed = refusal(error)
            if (failed !== null && failed !== 'limited') {
              setStatus(failed)
              return
            }
            if (failed === 'limited') setStatus('limited')
          }
        }
        await pause(RENEW_MS, signal)
      }
    }

    const follow = async (): Promise<void> => {
      let failures = 0
      while (!signal.aborted) {
        try {
          const body = await openLive(machineId, signal)
          failures = 0
          for await (const event of parseEventStream(body)) {
            if (event.event !== 'sample') continue
            const sample = parseSample(event.id, event.data)
            if (sample === null || !idAfter(sample.id, lastId)) continue
            lastId = sample.id
            heard = true
            setStatus('live')
            setSamples((buffer) => append(buffer, sample))
          }
        } catch (error) {
          if (signal.aborted) return
          const failed = refusal(error)
          if (failed !== null) {
            setStatus(failed)
            if (failed !== 'limited') return
          }
        }
        if (signal.aborted) return
        const delay = RETRY_MS[Math.min(failures, RETRY_MS.length - 1)] ?? 1_000
        failures += 1
        await pause(delay, signal)
      }
    }

    void renew()
    void follow()
    const waiting = setTimeout(() => {
      if (!heard) setStatus((current) => (current === 'connecting' ? 'waiting' : current))
    }, WAITING_MS)
    return () => {
      clearTimeout(waiting)
      stop.abort()
    }
  }, [machineId, enabled])

  return { status, samples }
}

import { useSyncExternalStore } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { parseEventStream } from '@/shared/lib/http/event-stream'
import { PARTS_PAGE, type RawPart } from '../api/assistant'
import type { Via } from './chat-parts'

export type StreamStatus = 'connecting' | 'ready' | 'not-found' | 'forbidden'

export type StreamDeps = {
  follow: boolean
  getParts(after: number): Promise<{ items: RawPart[] }>
  openStream(after: number, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>
  cursor(): number
  skipCatchUp(): boolean
  merge(items: RawPart[], via: Via): void
  setStatus(status: StreamStatus): void
  onClosed(): void
}

export const WATCHDOG_MS = 45_000
export const BACKOFF_MS: readonly number[] = [1_000, 2_000, 5_000, 10_000, 30_000]
export const HIDDEN_CLOSE_MS = 60_000
export const LINGER_MS = 2_000

class Silence extends Error {}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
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

function rawPartOf(data: string): RawPart | null {
  try {
    const value: unknown = JSON.parse(data)
    if (typeof value !== 'object' || value === null) return null
    const candidate = value as Partial<RawPart>
    const valid =
      typeof candidate.seq === 'number' &&
      Number.isInteger(candidate.seq) &&
      (candidate.role === 'person' || candidate.role === 'assistant') &&
      typeof candidate.kind === 'string' &&
      typeof candidate.body === 'object' &&
      candidate.body !== null
    return valid ? (value as RawPart) : null
  } catch {
    return null
  }
}

async function catchUp(deps: StreamDeps, signal: AbortSignal): Promise<void> {
  for (;;) {
    const page = await deps.getParts(deps.cursor())
    if (signal.aborted) return
    deps.merge(page.items, 'history')
    if (page.items.length < PARTS_PAGE) return
  }
}

async function follow(
  deps: StreamDeps,
  signal: AbortSignal,
  onConnected: () => void,
): Promise<boolean> {
  const connection = new AbortController()
  const abandon = () => connection.abort()
  signal.addEventListener('abort', abandon)
  let watchdog: ReturnType<typeof setTimeout> | undefined
  const arm = () => {
    clearTimeout(watchdog)
    watchdog = setTimeout(abandon, WATCHDOG_MS)
  }
  const cut = new Promise<never>((_, reject) => {
    connection.signal.addEventListener('abort', () => reject(new Silence()))
  })
  cut.catch(() => undefined)

  let heardAnything = false
  try {
    arm()
    const body = await Promise.race([deps.openStream(deps.cursor(), connection.signal), cut])
    onConnected()
    const events = parseEventStream(body, () => {
      heardAnything = true
      arm()
    })
    try {
      for (;;) {
        const next = await Promise.race([events.next(), cut])
        if (next.done) break
        if (next.value.event !== 'part') continue
        const part = rawPartOf(next.value.data)
        if (part !== null) deps.merge([part], 'stream')
      }
    } finally {
      void events.return().catch(() => undefined)
    }
    return heardAnything
  } finally {
    clearTimeout(watchdog)
    signal.removeEventListener('abort', abandon)
    connection.abort()
  }
}

async function loop(deps: StreamDeps, signal: AbortSignal): Promise<void> {
  let failures = 0
  let resume = false
  while (!signal.aborted) {
    try {
      if (!resume && !deps.skipCatchUp()) await catchUp(deps, signal)
      if (signal.aborted) return
      deps.setStatus('ready')
      if (!deps.follow) return
      const heard = await follow(deps, signal, () => {
        failures = 0
      })
      if (signal.aborted) return
      deps.onClosed()
      if (!heard) throw new Silence()
      resume = true
    } catch (error) {
      if (signal.aborted) return
      if (ApiError.is(error) && error.status === 404) {
        deps.setStatus('not-found')
        return
      }
      if (ApiError.is(error) && error.status === 403) {
        deps.setStatus('forbidden')
        return
      }
      deps.onClosed()
      resume = false
      const delay = BACKOFF_MS[Math.min(failures, BACKOFF_MS.length - 1)] ?? BACKOFF_MS[0] ?? 1_000
      failures += 1
      await sleep(delay, signal)
    }
  }
}

export type ChatStream = { acquire(): () => void; dispose(): void }

export function createChatStream(deps: StreamDeps, onIdle?: () => void): ChatStream {
  let holders = 0
  let lingerTimer: ReturnType<typeof setTimeout> | undefined
  let hiddenTimer: ReturnType<typeof setTimeout> | undefined
  let running: AbortController | null = null
  let suspended = false

  const start = () => {
    const controller = new AbortController()
    running = controller
    void loop(deps, controller.signal)
  }

  const stop = () => {
    running?.abort()
    running = null
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      hiddenTimer = setTimeout(() => {
        suspended = true
        stop()
      }, HIDDEN_CLOSE_MS)
      return
    }
    clearTimeout(hiddenTimer)
    if (suspended) {
      suspended = false
      start()
    }
  }

  const open = () => {
    start()
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility)
    }
  }

  const close = () => {
    stop()
    clearTimeout(hiddenTimer)
    suspended = false
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility)
    }
    onIdle?.()
  }

  return {
    acquire() {
      clearTimeout(lingerTimer)
      holders += 1
      if (holders === 1 && running === null && !suspended) open()
      let released = false
      return () => {
        if (released) return
        released = true
        holders -= 1
        if (holders === 0) {
          lingerTimer = setTimeout(close, LINGER_MS)
        }
      }
    },
    dispose() {
      clearTimeout(lingerTimer)
      holders = 0
      close()
    },
  }
}

const registry = new Map<string, { follow: boolean; stream: ChatStream }>()

export function watchChat(
  sessionId: string,
  follow: boolean,
  makeDeps: () => StreamDeps,
): () => void {
  let entry = registry.get(sessionId)
  if (entry !== undefined && entry.follow !== follow) {
    registry.delete(sessionId)
    entry.stream.dispose()
    entry = undefined
  }
  if (entry === undefined) {
    const created: { follow: boolean; stream: ChatStream } = {
      follow,
      stream: createChatStream(makeDeps(), () => {
        if (registry.get(sessionId) === created) registry.delete(sessionId)
      }),
    }
    registry.set(sessionId, created)
    entry = created
  }
  return entry.stream.acquire()
}

const statuses = new Map<string, StreamStatus>()
const statusListeners = new Set<() => void>()

export function setStreamStatus(sessionId: string, status: StreamStatus): void {
  statuses.set(sessionId, status)
  for (const listener of statusListeners) listener()
}

export function useStreamStatus(sessionId: string | null): StreamStatus {
  return useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener)
      return () => statusListeners.delete(listener)
    },
    () => (sessionId === null ? 'connecting' : (statuses.get(sessionId) ?? 'connecting')),
    () => 'connecting',
  )
}

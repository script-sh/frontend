import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { type ChatParts, EMPTY_PARTS, mergeParts } from './chat-parts'
import { createChatStream, type StreamDeps, WATCHDOG_MS } from './chat-stream'
import { done, person, tool } from './part-fixtures'

type Live = {
  stream: ReadableStream<Uint8Array>
  push(text: string): void
  end(): void
}

function live(): Live {
  const encoder = new TextEncoder()
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c
    },
  })
  return {
    stream,
    push: (text) => controller?.enqueue(encoder.encode(text)),
    end: () => controller?.close(),
  }
}

const frame = (part: { seq: number }) =>
  `id: ${part.seq}\nevent: part\ndata: ${JSON.stringify(part)}\n\n`

function harness(overrides: Partial<StreamDeps> = {}) {
  let chat: ChatParts = EMPTY_PARTS
  const opened: number[] = []
  const catchUps: number[] = []
  const merged: Array<{ seqs: number[]; via: string }> = []
  const streams: Live[] = []
  const deps: StreamDeps = {
    follow: true,
    getParts: vi.fn((after: number) => {
      catchUps.push(after)
      return Promise.resolve({ items: after === 0 ? [person(1)] : [] })
    }),
    openStream: vi.fn((after: number) => {
      opened.push(after)
      const next = live()
      streams.push(next)
      return Promise.resolve(next.stream)
    }),
    cursor: () => chat.cursor,
    skipCatchUp: () => false,
    merge: (items, via) => {
      chat = mergeParts(chat, items, via)
      merged.push({ seqs: items.map((item) => item.seq), via })
    },
    setStatus: vi.fn(),
    onClosed: vi.fn(),
    ...overrides,
  }
  return { deps, opened, catchUps, merged, streams, chat: () => chat }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('chat stream', () => {
  it('reconnects straight on the stream after a server close, asking from the cursor', async () => {
    const h = harness()
    const release = createChatStream(h.deps).acquire()
    await vi.advanceTimersByTimeAsync(0)
    expect(h.opened).toEqual([1])
    h.streams[0]?.push(frame(tool(2, 1)))
    h.streams[0]?.push(frame(tool(3, 1)))
    await vi.advanceTimersByTimeAsync(0)
    h.streams[0]?.end()
    await vi.advanceTimersByTimeAsync(0)
    expect(h.opened).toEqual([1, 3])
    expect(h.catchUps).toEqual([0])
    expect(h.merged.filter((entry) => entry.via === 'stream').map((entry) => entry.seqs)).toEqual([
      [2],
      [3],
    ])
    release()
  })

  it('does not reconnect after a 404, and says so', async () => {
    const h = harness({
      getParts: vi.fn(() =>
        Promise.reject(new ApiError({ status: 404, code: 'chat_not_found', message: '' })),
      ),
    })
    createChatStream(h.deps).acquire()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(h.deps.getParts).toHaveBeenCalledTimes(1)
    expect(h.opened).toEqual([])
    expect(h.deps.setStatus).toHaveBeenLastCalledWith('not-found')
  })

  it('aborts a socket that is silent for 45 s and redisplays, catching up first', async () => {
    const h = harness()
    createChatStream(h.deps).acquire()
    await vi.advanceTimersByTimeAsync(0)
    h.streams[0]?.push(frame(tool(2, 1)))
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS - 1_000)
    expect(h.opened).toEqual([1])
    await vi.advanceTimersByTimeAsync(1_500)
    expect(h.opened).toEqual([1])
    expect(h.deps.onClosed).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(h.catchUps).toEqual([0, 2])
    expect(h.opened).toEqual([1, 2])
    expect(h.merged.at(-1)?.via).toBe('history')
  })

  it('keeps a quiet socket alive while keepalives arrive', async () => {
    const h = harness()
    createChatStream(h.deps).acquire()
    await vi.advanceTimersByTimeAsync(0)
    for (let beat = 0; beat < 6; beat += 1) {
      await vi.advanceTimersByTimeAsync(15_000)
      h.streams[0]?.push(': keepalive\n\n')
    }
    expect(h.opened).toEqual([1])
  })

  it('streams a chat created here from the start without a catch-up', async () => {
    const h = harness({ skipCatchUp: () => true })
    createChatStream(h.deps).acquire()
    await vi.advanceTimersByTimeAsync(0)
    expect(h.catchUps).toEqual([])
    expect(h.opened).toEqual([0])
    h.streams[0]?.push(frame(done(2, 1)))
    await vi.advanceTimersByTimeAsync(0)
    expect(h.merged[0]).toEqual({ seqs: [2], via: 'stream' })
  })
})

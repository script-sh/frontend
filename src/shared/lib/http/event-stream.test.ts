import { describe, expect, it, vi } from 'vitest'
import { parseEventStream } from './event-stream'

function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk)
      controller.close()
    },
  })
}

async function collect(stream: ReadableStream<Uint8Array>, onActivity?: () => void) {
  const events = []
  for await (const event of parseEventStream(stream, onActivity)) events.push(event)
  return events
}

const encode = (text: string) => new TextEncoder().encode(text)

describe('parseEventStream', () => {
  it('reads a frame split in the middle of a line and of a multi-byte character', async () => {
    const bytes = encode('id: 7\nevent: part\ndata: {"t":"héllo"}\n\n')
    const cut = bytes.indexOf(0xc3) + 1
    const mid = 12
    const events = await collect(
      streamOf([bytes.slice(0, mid), bytes.slice(mid, cut), bytes.slice(cut)]),
    )
    expect(events).toEqual([{ id: '7', event: 'part', data: '{"t":"héllo"}' }])
  })

  it('handles CRLF and bare CR line ends, including a CRLF split between chunks', async () => {
    const events = await collect(
      streamOf([
        encode('id: 1\r\nevent: part\r\ndata: a\r'),
        encode('\n\r\nid: 2\revent: part\rdata: b\r\r'),
      ]),
    )
    expect(events.map((event) => [event.id, event.data])).toEqual([
      ['1', 'a'],
      ['2', 'b'],
    ])
  })

  it('ignores keepalive comments but still reports activity for every chunk', async () => {
    const onActivity = vi.fn()
    const events = await collect(
      streamOf([encode(': keepalive\n\n'), encode(': keepalive\n\n'), encode('data: x\n\n')]),
      onActivity,
    )
    expect(events).toEqual([{ id: null, event: 'message', data: 'x' }])
    expect(onActivity).toHaveBeenCalledTimes(3)
  })

  it('joins a multi-line data field with newlines and drops a frame that never ended', async () => {
    const events = await collect(streamOf([encode('data: one\ndata: two\n\ndata: unfinished')]))
    expect(events).toEqual([{ id: null, event: 'message', data: 'one\ntwo' }])
  })
})

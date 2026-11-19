export type ServerEvent = { id: string | null; event: string; data: string }

type Pending = { id: string | null; event: string; data: string[] }

function fresh(): Pending {
  return { id: null, event: 'message', data: [] }
}

function applyLine(line: string, pending: Pending): void {
  if (line.startsWith(':')) return
  const colon = line.indexOf(':')
  const field = colon === -1 ? line : line.slice(0, colon)
  let value = colon === -1 ? '' : line.slice(colon + 1)
  if (value.startsWith(' ')) value = value.slice(1)
  if (field === 'data') pending.data.push(value)
  else if (field === 'event') pending.event = value
  else if (field === 'id') pending.id = value
}

export async function* parseEventStream(
  stream: ReadableStream<Uint8Array>,
  onActivity?: () => void,
): AsyncGenerator<ServerEvent, void, undefined> {
  const reader = stream.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let pending = fresh()

  const drain = function* (final: boolean): Generator<ServerEvent, void, undefined> {
    for (;;) {
      const match = /\r\n|\n|\r/.exec(buffer)
      if (match === null) return
      if (match[0] === '\r' && match.index === buffer.length - 1 && !final) return
      const line = buffer.slice(0, match.index)
      buffer = buffer.slice(match.index + match[0].length)
      if (line === '') {
        if (pending.data.length > 0) {
          yield { id: pending.id, event: pending.event, data: pending.data.join('\n') }
        }
        pending = fresh()
      } else {
        applyLine(line, pending)
      }
    }
  }

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      onActivity?.()
      buffer += decoder.decode(value, { stream: true })
      yield* drain(false)
    }
    buffer += decoder.decode()
    yield* drain(true)
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

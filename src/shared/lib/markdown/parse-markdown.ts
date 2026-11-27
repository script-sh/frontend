export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'br' }

export type Block =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'list'; ordered: boolean; items: ListItem[] }

export type ListItem = { inlines: Inline[]; nested: Block[] }

const MAX_DEPTH = 8
const ESCAPABLE = /[\\`*_[\]()#+\-.!<>{}|~]/
const FENCE = /^ {0,3}(`{3,}|~{3,})/
const HEADING = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/
const BULLET = /^([ \t]*)[-*+][ \t]+(.*)$/
const NUMBERED = /^([ \t]*)\d{1,9}[.)][ \t]+(.*)$/

function isSpace(char: string | undefined): boolean {
  return char === undefined || /\s/.test(char)
}

function runLength(source: string, at: number, char: string): number {
  let end = at
  while (source[end] === char) end += 1
  return end - at
}

function pushText(out: Inline[], text: string): void {
  if (text.length === 0) return
  const last = out[out.length - 1]
  if (last !== undefined && last.type === 'text') last.text += text
  else out.push({ type: 'text', text })
}

function pushInline(out: Inline[], inline: Inline): void {
  if (inline.type === 'text') pushText(out, inline.text)
  else out.push(inline)
}

function codeSpanCloser(source: string): (from: number, length: number) => number {
  const exhaustedFrom = new Map<number, number>()
  return (from, length) => {
    const exhausted = exhaustedFrom.get(length)
    if (exhausted !== undefined && exhausted <= from) return -1
    let at = from
    while (at < source.length) {
      const next = source.indexOf('`', at)
      if (next === -1) break
      const run = runLength(source, next, '`')
      if (run === length) return next
      at = next + run
    }
    exhaustedFrom.set(length, Math.min(exhausted ?? from, from))
    return -1
  }
}

function matchingPairs(source: string, open: string, close: string, breaksAt?: string): Int32Array {
  const ends = new Int32Array(source.length).fill(-1)
  const stack: number[] = []
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at]
    if (char === '\\') {
      at += 1
    } else if (char === open) {
      stack.push(at)
    } else if (char === close) {
      const start = stack.pop()
      if (start !== undefined) ends[start] = at
    } else if (char === breaksAt) {
      stack.length = 0
    }
  }
  return ends
}

function plainOf(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) => {
      if (inline.type === 'text' || inline.type === 'code') return inline.text
      if (inline.type === 'br') return ' '
      return plainOf(inline.children)
    })
    .join('')
}

type Delimiter = { type: 'delimiter'; count: number; canOpen: boolean; canClose: boolean }
type Settled = { type: 'settled'; inline: Inline; depth: number }
type Item = Delimiter | Settled

function depthOf(item: Item): number {
  return item.type === 'delimiter' ? 0 : item.depth
}

function itemsToInlines(items: readonly Item[]): Inline[] {
  const out: Inline[] = []
  for (const item of items) {
    if (item.type === 'delimiter') pushText(out, '*'.repeat(item.count))
    else pushInline(out, item.inline)
  }
  return out
}

function pairEmphasis(items: Item[]): Inline[] {
  let at = 0
  let floor = 0
  while (at < items.length) {
    const closer = items[at] as Item
    if (closer.type !== 'delimiter' || !closer.canClose || closer.count === 0) {
      at += 1
      continue
    }
    let from = at - 1
    while (from >= floor) {
      const candidate = items[from] as Item
      if (candidate.type === 'delimiter' && candidate.canOpen && candidate.count > 0) break
      from -= 1
    }
    if (from < floor) {
      floor = at
      at += 1
      continue
    }
    const opener = items[from] as Delimiter
    const inner = items.slice(from + 1, at)
    let depth = 1
    for (const item of inner) depth = Math.max(depth, depthOf(item) + 1)
    if (depth > MAX_DEPTH) {
      at += 1
      continue
    }
    const use = opener.count >= 2 && closer.count >= 2 ? 2 : 1
    opener.count -= use
    closer.count -= use
    const children = itemsToInlines(inner)
    const inline: Inline = use === 2 ? { type: 'strong', children } : { type: 'em', children }
    items.splice(from + 1, at - from - 1, { type: 'settled', inline, depth })
    at = from + 2
  }
  return itemsToInlines(items)
}

export function parseInline(source: string, depth = 0): Inline[] {
  const items: Item[] = []
  const buffer: Inline[] = []
  const flush = (): void => {
    for (const inline of buffer) items.push({ type: 'settled', inline, depth: 0 })
    buffer.length = 0
  }
  const codeSpanEnd = codeSpanCloser(source)
  const bracketEnds = matchingPairs(source, '[', ']')
  const parenEnds = matchingPairs(source, '(', ')', '\n')
  let at = 0
  while (at < source.length) {
    const char = source[at] as string
    if (char === '\n') {
      buffer.push({ type: 'br' })
      at += 1
    } else if (
      char === '\\' &&
      at + 1 < source.length &&
      ESCAPABLE.test(source[at + 1] as string)
    ) {
      pushText(buffer, source[at + 1] as string)
      at += 2
    } else if (char === '`') {
      const run = runLength(source, at, '`')
      const close = codeSpanEnd(at + run, run)
      if (close === -1) {
        pushText(buffer, '`'.repeat(run))
        at += run
      } else {
        const inner = source.slice(at + run, close).replace(/\n/g, ' ')
        const padded = inner.length > 2 && inner.startsWith(' ') && inner.endsWith(' ')
        buffer.push({ type: 'code', text: padded ? inner.slice(1, -1) : inner })
        at = close + run
      }
    } else if (
      (char === '[' || (char === '!' && source[at + 1] === '[')) &&
      (depth < MAX_DEPTH || char === '!')
    ) {
      const open = char === '!' ? at + 1 : at
      const close = bracketEnds[open] ?? -1
      const target = close === -1 || source[close + 1] !== '(' ? -1 : (parenEnds[close + 1] ?? -1)
      if (close === -1 || target === -1) {
        pushText(buffer, char)
        at += 1
      } else {
        const label = source.slice(open + 1, close)
        if (char === '!') pushText(buffer, plainOf(parseInline(label, depth + 1)))
        else for (const inline of parseInline(label, depth + 1)) pushInline(buffer, inline)
        at = target + 1
      }
    } else if (char === '*') {
      const run = runLength(source, at, '*')
      flush()
      items.push({
        type: 'delimiter',
        count: run,
        canOpen: !isSpace(source[at + run]),
        canClose: !isSpace(source[at - 1]),
      })
      at += run
    } else {
      pushText(buffer, char)
      at += 1
    }
  }
  flush()
  return pairEmphasis(items)
}

type Marker = { indent: number; ordered: boolean; text: string }

function indentWidth(whitespace: string): number {
  let width = 0
  for (const char of whitespace) width += char === '\t' ? 4 : 1
  return width
}

function markerOf(line: string): Marker | null {
  const bullet = BULLET.exec(line)
  if (bullet !== null) {
    return { indent: indentWidth(bullet[1] as string), ordered: false, text: bullet[2] as string }
  }
  const numbered = NUMBERED.exec(line)
  if (numbered !== null) {
    return {
      indent: indentWidth(numbered[1] as string),
      ordered: true,
      text: numbered[2] as string,
    }
  }
  return null
}

function isBlockStart(line: string): boolean {
  return FENCE.test(line) || HEADING.test(line) || markerOf(line) !== null
}

function parseList(
  lines: readonly string[],
  start: number,
  first: Marker,
  depth: number,
): { block: Block; next: number } {
  const items: ListItem[] = []
  let index = start
  while (index < lines.length) {
    const marker = markerOf(lines[index] as string)
    if (marker === null || marker.indent !== first.indent || marker.ordered !== first.ordered) break
    const text: string[] = [marker.text]
    const nested: Block[] = []
    index += 1
    while (index < lines.length) {
      const next = lines[index] as string
      if (next.trim().length === 0) break
      const deeper = markerOf(next)
      if (deeper !== null && deeper.indent > first.indent && depth < MAX_DEPTH) {
        const sub = parseList(lines, index, deeper, depth + 1)
        nested.push(sub.block)
        index = sub.next
        continue
      }
      if (nested.length > 0 || !/^[ \t]/.test(next) || isBlockStart(next)) break
      text.push(next.trim())
      index += 1
    }
    items.push({ inlines: parseInline(text.join('\n')), nested })
  }
  return { block: { type: 'list', ordered: first.ordered, items }, next: index }
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index] as string
    if (line.trim().length === 0) {
      index += 1
      continue
    }
    const fence = FENCE.exec(line)
    if (fence !== null) {
      const marker = fence[1] as string
      const body: string[] = []
      index += 1
      while (index < lines.length) {
        const current = lines[index] as string
        const closing = FENCE.exec(current)
        if (
          closing !== null &&
          (closing[1] as string)[0] === marker[0] &&
          (closing[1] as string).length >= marker.length &&
          current.trim() === closing[1]
        ) {
          index += 1
          break
        }
        body.push(current)
        index += 1
      }
      blocks.push({ type: 'code', text: body.join('\n') })
      continue
    }
    const heading = HEADING.exec(line)
    if (heading !== null) {
      blocks.push({
        type: 'paragraph',
        children: [{ type: 'strong', children: parseInline(heading[1] as string) }],
      })
      index += 1
      continue
    }
    const marker = markerOf(line)
    if (marker !== null) {
      const list = parseList(lines, index, marker, 0)
      blocks.push(list.block)
      index = list.next
      continue
    }
    const text: string[] = [line.trim()]
    index += 1
    while (index < lines.length) {
      const next = lines[index] as string
      if (next.trim().length === 0 || isBlockStart(next)) break
      text.push(next.trim())
      index += 1
    }
    blocks.push({ type: 'paragraph', children: parseInline(text.join('\n')) })
  }
  return blocks
}

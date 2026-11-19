import type { HeldPart } from './chat-parts'

export type StepPart = Extract<HeldPart, { kind: 'handoff' | 'tool' }>

export type Block =
  | { type: 'part'; part: HeldPart }
  | { type: 'steps'; steps: StepPart[]; live: boolean; seconds: number | null }

export function isStep(part: HeldPart): part is StepPart {
  return part.role === 'assistant' && (part.kind === 'handoff' || part.kind === 'tool')
}

export function stepSeconds(start: number | null, end: number | null): number | null {
  if (start === null || end === null || end < start) return null
  return Math.max(1, Math.round((end - start) / 1000))
}

export function blocksOf(parts: readonly HeldPart[], working: boolean): Block[] {
  const blocks: Block[] = []
  let index = 0
  while (index < parts.length) {
    const part = parts[index]
    if (part === undefined) break
    if (!isStep(part)) {
      blocks.push({ type: 'part', part })
      index += 1
      continue
    }
    const steps: StepPart[] = [part]
    let next = index + 1
    for (let following = parts[next]; following && isStep(following); following = parts[next]) {
      steps.push(following)
      next += 1
    }
    const live = working && next === parts.length
    const last = steps[steps.length - 1]
    const closing = parts[next]?.createdAt ?? last?.createdAt ?? null
    blocks.push({
      type: 'steps',
      steps,
      live,
      seconds: live ? null : stepSeconds(part.createdAt, closing),
    })
    index = next
  }
  return blocks
}

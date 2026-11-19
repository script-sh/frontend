import type { Session } from '../api/assistant'
import { type ChatParts, type HeldPart, isTerminal } from './chat-parts'

export function answers(part: HeldPart, personSeq: number): boolean {
  return part.answersSeq !== null && part.answersSeq >= personSeq
}

function newestPersonSeq(chat: ChatParts): number | null {
  let newest: number | null = null
  for (const part of chat.parts) {
    if (part.role === 'person' && (newest === null || part.seq > newest)) newest = part.seq
  }
  return newest
}

function settlesMessage(part: HeldPart, personSeq: number): boolean {
  if (!isTerminal(part) || part.optimistic) return false
  if (part.answersSeq === null) return part.seq > personSeq
  return answers(part, personSeq)
}

export function settled(chat: ChatParts, personSeq: number): boolean {
  return chat.parts.some(
    (part) =>
      settlesMessage(part, personSeq) ||
      (part.role === 'assistant' && part.kind === 'paused' && part.seq > personSeq),
  )
}

export function running(chat: ChatParts): boolean {
  let newest: HeldPart | null = null
  for (const part of chat.parts) {
    if (part.role === 'assistant' && (newest === null || part.seq > newest.seq)) newest = part
  }
  return newest !== null && !isTerminal(newest)
}

export function working(chat: ChatParts, session: Session): boolean {
  if (session.state !== 'active') return false

  const personSeq = newestPersonSeq(chat)
  const unsettled = personSeq !== null && !settled(chat, personSeq)
  return unsettled || running(chat)
}

export function silentPause(chat: ChatParts, session: Session): string | null {
  if (session.state !== 'paused') return null
  const personSeq = newestPersonSeq(chat) ?? 0
  const shown = chat.parts.some(
    (part) => part.role === 'assistant' && part.kind === 'paused' && part.seq > personSeq,
  )
  return shown ? null : session.pause_reason
}

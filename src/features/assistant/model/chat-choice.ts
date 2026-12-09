import type { ChatMode } from '../api/assistant'
import type { HeldPart } from './chat-parts'

export type LastChoice = { mode: ChatMode; targets: readonly string[] | null }

export function lastChoice(parts: readonly HeldPart[]): LastChoice | null {
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index]
    if (part?.role === 'person' && part.kind === 'text') {
      return { mode: part.mode, targets: part.targets }
    }
  }
  return null
}

export function offeredMode(mode: ChatMode, offered: readonly ChatMode[]): ChatMode {
  return offered.includes(mode) ? mode : 'normal'
}

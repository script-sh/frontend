import type { HeldPart } from './chat-parts'

type SuggestionsPart = Extract<HeldPart, { kind: 'suggestions' }>

export function liveSuggestions(parts: readonly HeldPart[]): SuggestionsPart | null {
  let newest: SuggestionsPart | null = null
  for (const part of parts) {
    if (part.kind === 'suggestions' && (newest === null || part.seq > newest.seq)) newest = part
  }
  if (newest === null) return null
  const after = newest
  const superseded = parts.some(
    (part) =>
      part.seq > after.seq &&
      (part.role === 'person' ||
        (part.turnId !== null && after.turnId !== null && part.turnId !== after.turnId)),
  )
  return superseded ? null : after
}

export type OpenInputs = {
  ready: boolean
  ended: boolean
  unavailable: boolean
  stateLoaded: boolean
  gated: boolean
  cooldown: number
}

export function composerOpen(input: OpenInputs): boolean {
  return (
    input.ready &&
    !input.ended &&
    !input.unavailable &&
    input.stateLoaded &&
    !input.gated &&
    input.cooldown === 0
  )
}

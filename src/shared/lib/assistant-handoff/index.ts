export type AssistantStart = { text: string; targets: readonly string[] }

let pending: AssistantStart | null = null

export function offerAssistantStart(start: AssistantStart): void {
  pending = start
}

export function peekAssistantStart(): AssistantStart | null {
  return pending
}

export function clearAssistantStart(): void {
  pending = null
}

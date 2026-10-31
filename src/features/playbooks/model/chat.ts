export const MAX_CHAT_TURNS = 12
export const MAX_TURN_LENGTH = 2000

export type ChatTurn = {
  id: number
  role: 'user' | 'assistant'
  content: string
  silent?: { steps: number }
}

export function assistantReply(
  notes: readonly string[],
  stepCount: number,
): Pick<ChatTurn, 'content' | 'silent'> {
  const said = notes.join(' ').trim().slice(0, MAX_TURN_LENGTH)
  return said === ''
    ? { content: `Draft updated: ${stepCount} steps.`, silent: { steps: stepCount } }
    : { content: said }
}

export function withExchange(
  history: readonly ChatTurn[],
  asked: string,
  answered: Pick<ChatTurn, 'content' | 'silent'>,
): ChatTurn[] {
  const next = (history.at(-1)?.id ?? 0) + 1
  return [
    ...history,
    { id: next, role: 'user' as const, content: asked.slice(0, MAX_TURN_LENGTH) },
    { id: next + 1, role: 'assistant' as const, ...answered },
  ].slice(-MAX_CHAT_TURNS)
}

export function withoutLastExchange(history: readonly ChatTurn[]): ChatTurn[] {
  return history.slice(0, Math.max(0, history.length - 2))
}

export function historyRequest(
  history: readonly ChatTurn[],
): { role: ChatTurn['role']; content: string }[] {
  return history.map(({ role, content }) => ({ role, content }))
}

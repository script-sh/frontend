import { composerGate } from './allowance'
import { composerOpen } from './suggestions'
import { useAssistantState } from './use-assistant'
import type { Chat } from './use-chat'
import { useCooldown } from './use-cooldown'

export function useComposerOpen(chat: Chat, workspaceId: string): boolean {
  const state = useAssistantState(workspaceId)
  const cooldown = useCooldown(chat.sendError)
  return composerOpen({
    ready: chat.sessionId === null || chat.loadState === 'ready',
    ended: chat.session?.state === 'ended',
    unavailable: chat.sendError?.code === 'assistant_unavailable',
    stateLoaded: state.data !== undefined,
    gated: state.data !== undefined && composerGate(state.data) !== null,
    cooldown,
  })
}

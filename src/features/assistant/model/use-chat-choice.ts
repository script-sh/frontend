'use client'

import { useState } from 'react'
import type { AssistantState } from '../api/assistant'
import {
  type HeldChoice,
  PLAIN_CHOICE,
  restoreChoice,
  useStoredChoice,
  writeStoredChoice,
} from './chat-choice'
import { useAssistantState } from './use-assistant'

export type ChatChoiceState = {
  choice: HeldChoice
  status: AssistantState | undefined
  pick(change: Partial<HeldChoice>): void
}

export function useChatChoice({
  workspaceId,
  sessionId,
  previous,
  startInPlaybook,
  startTargets,
}: {
  workspaceId: string | null
  sessionId: string | null
  previous: HeldChoice | null
  startInPlaybook: boolean
  startTargets: readonly string[] | null
}): ChatChoiceState {
  const status = useAssistantState(workspaceId).data
  const stored = useStoredChoice(workspaceId)
  const [picked, setPicked] = useState<{ key: string; value: HeldChoice } | null>(null)
  const key = `${workspaceId ?? ''}|${sessionId ?? ''}`
  const fresh = stored ?? PLAIN_CHOICE
  const wanted =
    picked?.key === key
      ? picked.value
      : (previous ??
        (startInPlaybook
          ? { ...fresh, mode: 'playbook' as const, targets: startTargets ?? fresh.targets }
          : fresh))
  const choice = status === undefined ? wanted : restoreChoice(wanted, status)

  const pick = (change: Partial<HeldChoice>): void => {
    const next = { ...choice, ...change }
    const value = next.mode === 'playbook' ? next : { ...next, targets: null }
    setPicked({ key, value })
    writeStoredChoice(workspaceId, value)
  }

  return { choice, status, pick }
}

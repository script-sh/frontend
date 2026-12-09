import { asTargets, OS_TARGETS, type OsTargetValue } from '@/features/playbooks'
import type { ChatContext } from '../api/assistant'
import type { HeldPart } from './chat-parts'
import { MAX_MESSAGE } from './composer-layout'

const TARGET_HINT = '\n\nPlaybook mode. If creating or revising a playbook, use these OS targets: '
const PLAYBOOK_CONTEXT: ChatContext = { destination: 'new_playbook', params: {} }

export const MAX_PLAYBOOK_MESSAGE = MAX_MESSAGE - TARGET_HINT.length - OS_TARGETS.join(', ').length

export function playbookMessage(text: string, targets: readonly OsTargetValue[]) {
  return {
    text: `${text.trim()}${TARGET_HINT}${targets.join(', ')}`,
    context: PLAYBOOK_CONTEXT,
  }
}

export function readPlaybookMessage(text: string, context: ChatContext | null) {
  if (context?.destination !== PLAYBOOK_CONTEXT.destination) return null
  const marker = text.lastIndexOf(TARGET_HINT)
  if (marker < 1) return null
  const rawTargets = text.slice(marker + TARGET_HINT.length)
  const targets = asTargets(rawTargets.split(', '))
  if (targets.length === 0 || rawTargets !== targets.join(', ')) return null
  return { text: text.slice(0, marker), targets }
}

export function isAutoApplyCommand(text: string): boolean {
  return /^\/apply [a-z0-9][a-z0-9_-]{0,62}$/.test(text.trim())
}

export function lastPlaybookMessage(parts: readonly HeldPart[]) {
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index]
    if (part?.role === 'person' && part.kind === 'text' && !isAutoApplyCommand(part.text)) {
      return readPlaybookMessage(part.text, part.context)
    }
  }
  return null
}

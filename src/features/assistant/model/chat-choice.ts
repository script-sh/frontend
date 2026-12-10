import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import type {
  AssistantState,
  ChatChoice,
  ChatMode,
  ChatModelChoice,
  Effort,
  ModelRef,
} from '../api/assistant'
import type { HeldPart } from './chat-parts'

export type HeldChoice = {
  mode: ChatMode
  targets: readonly string[] | null
  model: ModelRef | null
  effort: Effort | null
}

export const PLAIN_CHOICE: HeldChoice = { mode: 'normal', targets: null, model: null, effort: null }

export function lastChoice(parts: readonly HeldPart[]): HeldChoice | null {
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index]
    if (part?.role === 'person' && part.kind === 'text') {
      return { mode: part.mode, targets: part.targets, model: part.model, effort: part.effort }
    }
  }
  return null
}

export function offeredMode(mode: ChatMode, offered: readonly ChatMode[]): ChatMode {
  return offered.includes(mode) ? mode : 'normal'
}

export function refOf(entry: ChatModelChoice): ModelRef | null {
  if (entry.source === 'platform') return { platform: true }
  if (entry.provider_id === null || entry.model === null) return null
  return { provider_id: entry.provider_id, id: entry.model }
}

export function isModel(entry: ChatModelChoice, ref: ModelRef): boolean {
  if ('platform' in ref) return entry.source === 'platform'
  return (
    entry.source === 'workspace' && entry.provider_id === ref.provider_id && entry.model === ref.id
  )
}

export function defaultModel(status: AssistantState): ChatModelChoice | undefined {
  return status.models?.find((entry) => entry.id === status.default_model)
}

export function chosenModel(
  choice: HeldChoice,
  status: AssistantState,
): ChatModelChoice | undefined {
  const { model } = choice
  if (model === null) return defaultModel(status)
  return status.models?.find((entry) => isModel(entry, model)) ?? defaultModel(status)
}

export function restoreChoice(stored: HeldChoice, status: AssistantState): HeldChoice {
  const { model: wanted, effort: wantedEffort } = stored
  const picked =
    wanted === null
      ? undefined
      : status.models?.find((entry) => entry.usable && isModel(entry, wanted))
  const model = picked === undefined || picked.is_default ? null : wanted
  const effective = picked ?? defaultModel(status)
  const effort =
    wantedEffort !== null && effective?.efforts.includes(wantedEffort) === true
      ? wantedEffort
      : null
  const mode = offeredMode(stored.mode, status.modes ?? ['normal'])
  return { mode, targets: mode === 'playbook' ? stored.targets : null, model, effort }
}

export function chatChoiceOf(choice: HeldChoice): ChatChoice {
  return {
    mode: choice.mode,
    ...(choice.mode === 'playbook' && choice.targets !== null ? { targets: choice.targets } : {}),
    ...(choice.model === null ? {} : { model: choice.model }),
    ...(choice.effort === null ? {} : { effort: choice.effort }),
  }
}

const modelRef = z.union([
  z.object({ platform: z.literal(true) }).transform((): ModelRef => ({ platform: true })),
  z
    .object({ provider_id: z.string(), id: z.string() })
    .transform((ref): ModelRef => ({ provider_id: ref.provider_id, id: ref.id })),
])

const storedChoice = z.object({
  mode: z.enum(['ask', 'playbook', 'normal']).catch('normal'),
  targets: z.array(z.string()).nullable().catch(null),
  model: modelRef.nullable().catch(null),
  effort: z.enum(['low', 'medium', 'high']).nullable().catch(null),
})

const choiceKey = (workspaceId: string): string => `sh:assistant:choice:${workspaceId}`

export function parseStoredChoice(raw: string | null): HeldChoice | null {
  if (raw === null) return null
  try {
    const parsed = storedChoice.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()
const snapshots = new Map<string, { raw: string | null; choice: HeldChoice | null }>()

function readRaw(workspaceId: string): string | null {
  try {
    return localStorage.getItem(choiceKey(workspaceId))
  } catch {
    return null
  }
}

export function readStoredChoice(workspaceId: string | null): HeldChoice | null {
  if (workspaceId === null) return null
  const raw = readRaw(workspaceId)
  const cached = snapshots.get(workspaceId)
  if (cached !== undefined && cached.raw === raw) return cached.choice
  const choice = parseStoredChoice(raw)
  snapshots.set(workspaceId, { raw, choice })
  return choice
}

export function writeStoredChoice(workspaceId: string | null, choice: HeldChoice): void {
  if (workspaceId === null) return
  try {
    localStorage.setItem(choiceKey(workspaceId), JSON.stringify(choice))
  } catch {
    return
  } finally {
    for (const listener of listeners) listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStoredChoice(workspaceId: string | null): HeldChoice | null {
  return useSyncExternalStore(
    subscribe,
    () => readStoredChoice(workspaceId),
    () => null,
  )
}

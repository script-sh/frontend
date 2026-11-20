import { useSyncExternalStore } from 'react'

export type AssistantPrefs = { panelOpen: boolean; panelChat: Record<string, string> }

const DEFAULT_PREFS: AssistantPrefs = { panelOpen: false, panelChat: {} }

const keyFor = (userId: number): string => `sh:assistant:${userId}`

const listeners = new Set<() => void>()
const snapshots = new Map<string, { raw: string | null; prefs: AssistantPrefs }>()

function parsePrefs(raw: string | null): AssistantPrefs {
  if (raw === null) return DEFAULT_PREFS
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return DEFAULT_PREFS
    const { panelOpen, panelChat } = value as { panelOpen?: unknown; panelChat?: unknown }
    const chats: Record<string, string> = {}
    if (typeof panelChat === 'object' && panelChat !== null) {
      for (const [workspaceId, sessionId] of Object.entries(panelChat)) {
        if (typeof sessionId === 'string') chats[workspaceId] = sessionId
      }
    }
    return { panelOpen: panelOpen === true, panelChat: chats }
  } catch {
    return DEFAULT_PREFS
  }
}

function readRaw(userId: number): string | null {
  try {
    return localStorage.getItem(keyFor(userId))
  } catch {
    return null
  }
}

export function readPrefs(userId: number | null): AssistantPrefs {
  if (userId === null) return DEFAULT_PREFS
  const raw = readRaw(userId)
  const key = keyFor(userId)
  const cached = snapshots.get(key)
  if (cached !== undefined && cached.raw === raw) return cached.prefs
  const prefs = parsePrefs(raw)
  snapshots.set(key, { raw, prefs })
  return prefs
}

function writePrefs(userId: number | null, next: AssistantPrefs): void {
  if (userId === null) return
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(next))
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

export function useAssistantPrefs(userId: number | null): AssistantPrefs {
  return useSyncExternalStore(
    subscribe,
    () => readPrefs(userId),
    () => DEFAULT_PREFS,
  )
}

export function setPanelOpen(userId: number | null, open: boolean): void {
  writePrefs(userId, { ...readPrefs(userId), panelOpen: open })
}

export function setPanelChat(
  userId: number | null,
  workspaceId: string,
  sessionId: string | null,
): void {
  const current = readPrefs(userId)
  const panelChat = { ...current.panelChat }
  if (sessionId === null) delete panelChat[workspaceId]
  else panelChat[workspaceId] = sessionId
  writePrefs(userId, { ...current, panelChat })
}

type ChatMarks = {
  ownSeqs: Set<number>
  createdHere: boolean
  executedSeqs: Set<number>
  pushedFor: Set<number>
}

const marks = new Map<string, ChatMarks>()

function marksOf(sessionId: string): ChatMarks {
  let found = marks.get(sessionId)
  if (found === undefined) {
    found = {
      ownSeqs: new Set(),
      createdHere: false,
      executedSeqs: new Set(),
      pushedFor: new Set(),
    }
    marks.set(sessionId, found)
  }
  return found
}

export function markOwnSeq(sessionId: string, seq: number): void {
  marksOf(sessionId).ownSeqs.add(seq)
}

export function markCreatedHere(sessionId: string): void {
  marksOf(sessionId).createdHere = true
}

export function markExecuted(sessionId: string, seq: number): void {
  marksOf(sessionId).executedSeqs.add(seq)
}

export function markPushed(sessionId: string, personSeq: number): boolean {
  const pushed = marksOf(sessionId).pushedFor
  const first = !pushed.has(personSeq)
  pushed.add(personSeq)
  return first
}

export function chatMarks(sessionId: string): Readonly<ChatMarks> {
  return marksOf(sessionId)
}

export function forgetChat(sessionId: string): void {
  marks.delete(sessionId)
}

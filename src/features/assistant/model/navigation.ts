import { type Href, routes } from '@/shared/config/routes'
import type { HeldPart } from './chat-parts'
import { focusOf, resolveDestination, runsItself } from './destinations'
import { chatMarks, markExecuted, markPushed } from './store'

type NavigatePart = Extract<HeldPart, { kind: 'navigate' }>

export type ChatFacts = {
  parts: readonly HeldPart[]
  ownSeqs: ReadonlySet<number>
  createdHere: boolean
  executedSeqs: ReadonlySet<number>
  chatWorkspaceId: string
  memberWorkspaceIds: readonly string[]
}

export function isAssistantPath(pathname: string | null): boolean {
  return pathname === '/' || (pathname?.startsWith('/assistant/') ?? false)
}

export function chatIdOfPath(pathname: string | null): string | null {
  const prefix = '/assistant/'
  if (pathname === null || pathname === routes.assistantPlaybook() || !pathname.startsWith(prefix))
    return null
  return pathname.slice(prefix.length).split('/')[0] || null
}

function newestPerson(parts: readonly HeldPart[]): HeldPart | null {
  let newest: HeldPart | null = null
  for (const part of parts) {
    if (part.role === 'person' && (newest === null || part.seq > newest.seq)) newest = part
  }
  return newest
}

function isOwn(person: HeldPart, facts: ChatFacts): boolean {
  if (facts.ownSeqs.has(person.seq)) return true
  return facts.createdHere && facts.parts.filter((part) => part.role === 'person').length === 1
}

export function shouldExecute(part: NavigatePart, facts: ChatFacts): boolean {
  if (part.via !== 'stream' || !part.auto || !runsItself(part)) return false
  if (facts.executedSeqs.has(part.seq)) return false
  const person = newestPerson(facts.parts)
  if (person === null || !isOwn(person, facts)) return false
  if (part.answersSeq === null || part.answersSeq < person.seq) return false
  if (!facts.memberWorkspaceIds.includes(facts.chatWorkspaceId)) return false
  return resolveDestination(part, facts.chatWorkspaceId) !== null
}

export type LiveDeps = {
  currentWorkspaceId: string | null
  switchWorkspace(id: string): void
  reveal(): void
  push(href: Href): void
  replace(href: Href): void
  spotlight(key: string, href: Href): void
}

export function executeLive(
  sessionId: string,
  parts: readonly HeldPart[],
  chatWorkspaceId: string,
  memberWorkspaceIds: readonly string[],
  deps: LiveDeps,
): void {
  const marks = chatMarks(sessionId)
  const facts: ChatFacts = {
    parts,
    ownSeqs: marks.ownSeqs,
    createdHere: marks.createdHere,
    executedSeqs: marks.executedSeqs,
    chatWorkspaceId,
    memberWorkspaceIds,
  }
  let currentWorkspaceId = deps.currentWorkspaceId
  for (const part of parts) {
    if (part.kind !== 'navigate' || !shouldExecute(part, facts)) continue
    const href = resolveDestination(part, chatWorkspaceId)
    const person = newestPerson(parts)
    if (href === null || person === null) continue
    markExecuted(sessionId, part.seq)
    if (currentWorkspaceId !== chatWorkspaceId) {
      deps.switchWorkspace(chatWorkspaceId)
      currentWorkspaceId = chatWorkspaceId
    }
    deps.reveal()
    if (markPushed(sessionId, person.seq)) deps.push(href)
    else deps.replace(href)
    const focus = focusOf(part)
    if (focus !== null) deps.spotlight(focus, href)
  }
}

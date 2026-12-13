'use client'

import { type QueryClient, skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type ChatChoice,
  type ChatContext,
  getParts,
  getSession,
  NORMAL_CHOICE,
  openStream,
  postMessage,
  postSession,
  type Session,
  stopSession,
} from '../api/assistant'
import { type ChatParts, EMPTY_PARTS, isTerminal, mergeOptimistic, mergeParts } from './chat-parts'
import { type StreamDeps, setStreamStatus, useStreamStatus, watchChat } from './chat-stream'
import { chatMarks, markCreatedHere, markOwnSeq } from './store'
import { working as isWorking } from './turns'

export const SESSION_POLL_MS = 30_000

export const CHOICE_REFUSALS: ReadonlySet<string> = new Set([
  'ai_model_not_allowed',
  'ai_effort_unsupported',
])

export type LoadState = 'loading' | 'ready' | 'not-found' | 'forbidden' | 'error'

export type Chat = {
  sessionId: string | null
  session: Session | undefined
  parts: ChatParts | undefined
  working: boolean
  stopping: boolean
  loadState: LoadState
  send(text: string, context: ChatContext | null, choice?: ChatChoice): Promise<boolean>
  stop(): void
  sending: boolean
  sendError: ApiError | null
}

function partsOf(client: QueryClient, sessionId: string): ChatParts {
  return client.getQueryData<ChatParts>(queryKeys.assistantParts(sessionId)) ?? EMPTY_PARTS
}

export function refreshOpenPage(client: QueryClient): void {
  void client.invalidateQueries({
    type: 'active',
    predicate: (query) => !String(query.queryKey[0]).startsWith('assistant'),
  })
}

function streamDeps(client: QueryClient, sessionId: string, follow: boolean): StreamDeps {
  const settle = () => {
    const workspaceId = client.getQueryData<Session>(
      queryKeys.assistantSession(sessionId),
    )?.workspace_id
    void client.invalidateQueries({ queryKey: queryKeys.assistantSession(sessionId) })
    if (workspaceId !== undefined) {
      void client.invalidateQueries({ queryKey: queryKeys.assistant(workspaceId) })
      void client.invalidateQueries({ queryKey: queryKeys.assistantSessions(workspaceId) })
    }
  }
  return {
    follow,
    getParts: (after) => getParts(sessionId, after),
    openStream: (after, signal) => openStream(sessionId, after, signal),
    cursor: () => partsOf(client, sessionId).cursor,
    skipCatchUp: () => chatMarks(sessionId).createdHere && partsOf(client, sessionId).cursor === 0,
    merge: (items, via) => {
      client.setQueryData<ChatParts>(queryKeys.assistantParts(sessionId), (current) =>
        mergeParts(current ?? EMPTY_PARTS, items, via),
      )
      if (!items.some((raw) => isTerminal(raw))) return
      settle()
      if (via === 'stream') refreshOpenPage(client)
    },
    setStatus: (status) => setStreamStatus(sessionId, status),
    onClosed: () =>
      void client.invalidateQueries({ queryKey: queryKeys.assistantSession(sessionId) }),
  }
}

function asApiError(cause: unknown): ApiError {
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

async function withoutContextOnRefusal<T>(
  context: ChatContext | null,
  call: (context: ChatContext | null) => Promise<T>,
): Promise<T> {
  try {
    return await call(context)
  } catch (cause) {
    if (context !== null && ApiError.is(cause) && cause.code === 'invalid_context') {
      return call(null)
    }
    throw cause
  }
}

export function useSessionPoll(sessionId: string | null, active: boolean): void {
  useQuery<Session, ApiError>({
    queryKey: queryKeys.assistantSession(sessionId ?? ''),
    queryFn: sessionId === null ? skipToken : () => getSession(sessionId),
    enabled: sessionId !== null && active,
    refetchInterval: active ? SESSION_POLL_MS : false,
  })
}

export type ChatOptions = { onCreated?: (created: Session) => void }

export function useChat(sessionId: string | null, options: ChatOptions = {}): Chat {
  const client = useQueryClient()
  const router = useRouter()
  const { current } = useCurrentWorkspace()
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<ApiError | null>(null)
  const [stopMark, setStopMark] = useState<number | null>(null)

  const sessionQuery = useQuery<Session, ApiError>({
    queryKey: queryKeys.assistantSession(sessionId ?? ''),
    queryFn: sessionId === null ? skipToken : () => getSession(sessionId),
    enabled: sessionId !== null,
    retry: (count, error) => error.status >= 500 && count < 2,
  })
  const partsQuery = useQuery<ChatParts>({
    queryKey: queryKeys.assistantParts(sessionId ?? ''),
    queryFn: skipToken,
    initialData: EMPTY_PARTS,
    staleTime: Number.POSITIVE_INFINITY,
    enabled: sessionId !== null,
  })
  const streamStatus = useStreamStatus(sessionId)

  const session = sessionQuery.data
  const parts = sessionId === null ? undefined : partsQuery.data
  const working = session !== undefined && parts !== undefined && isWorking(parts, session)
  const watchable = session !== undefined
  const follow = session?.state !== 'ended'

  useSessionPoll(sessionId, working)

  useEffect(() => {
    if (sessionId === null || !watchable) return undefined
    return watchChat(sessionId, follow, () => streamDeps(client, sessionId, follow))
  }, [client, sessionId, watchable, follow])

  const highestSeq = parts?.parts.at(-1)?.seq ?? 0
  const stopping =
    stopMark !== null &&
    working &&
    !(parts?.parts ?? []).some((part) => isTerminal(part) && part.seq > stopMark)

  const failWith = (error: ApiError) => {
    setSendError(error)
    const workspaceId = session?.workspace_id ?? current?.id
    if (CHOICE_REFUSALS.has(error.code) && workspaceId !== undefined) {
      void client.invalidateQueries({ queryKey: queryKeys.assistant(workspaceId) })
    }
    if (sessionId === null) return
    if (error.code === 'session_ended') {
      client.setQueryData<Session>(queryKeys.assistantSession(sessionId), (cached) =>
        cached === undefined ? cached : { ...cached, state: 'ended' },
      )
    } else if (error.status === 404) {
      void client.invalidateQueries({ queryKey: queryKeys.assistantSession(sessionId) })
    }
    if (error.code === 'assistant_disabled' && session !== undefined) {
      void client.invalidateQueries({ queryKey: queryKeys.assistant(session.workspace_id) })
    }
  }

  const sendInto = async (
    text: string,
    context: ChatContext | null,
    choice: ChatChoice,
  ): Promise<void> => {
    if (sessionId === null) {
      if (current === undefined) throw new ApiError({ status: 0, code: 'network', message: '' })
      const created = await withoutContextOnRefusal(context, (sent) =>
        postSession(current.id, text, sent, choice),
      )
      markCreatedHere(created.id)
      client.setQueryData<Session>(queryKeys.assistantSession(created.id), created)
      void client.invalidateQueries({ queryKey: queryKeys.assistantSessions(current.id) })
      if (options.onCreated === undefined) router.replace(routes.assistantChat(created.id))
      else options.onCreated(created)
      return
    }
    const { seq } = await withoutContextOnRefusal(context, (sent) =>
      postMessage(sessionId, text, sent, choice),
    )
    markOwnSeq(sessionId, seq)
    client.setQueryData<ChatParts>(queryKeys.assistantParts(sessionId), (cached) =>
      mergeOptimistic(cached ?? EMPTY_PARTS, seq, text, context, choice),
    )
    client.setQueryData<Session>(queryKeys.assistantSession(sessionId), (cached) =>
      cached === undefined ? cached : { ...cached, state: 'active', pause_reason: null },
    )
    setStopMark(null)
    if (session !== undefined) {
      void client.invalidateQueries({ queryKey: queryKeys.assistantSessions(session.workspace_id) })
    }
  }

  const send = async (
    text: string,
    context: ChatContext | null,
    choice: ChatChoice = NORMAL_CHOICE,
  ): Promise<boolean> => {
    if (sending) return false
    setSending(true)
    setSendError(null)
    try {
      await sendInto(text, context, choice)
      return true
    } catch (cause) {
      failWith(asApiError(cause))
      return false
    } finally {
      setSending(false)
    }
  }

  const stop = (): void => {
    if (sessionId === null) return
    setStopMark(highestSeq)
    stopSession(sessionId).catch((cause: unknown) => {
      setStopMark(null)
      failWith(asApiError(cause))
    })
  }

  const loadState = loadStateOf(
    sessionQuery.error,
    streamStatus,
    session !== undefined,
    (parts?.parts.length ?? 0) > 0,
  )

  return { sessionId, session, parts, working, stopping, loadState, send, stop, sending, sendError }
}

function loadStateOf(
  error: ApiError | null,
  stream: ReturnType<typeof useStreamStatus>,
  hasSession: boolean,
  hasParts: boolean,
): LoadState {
  if (error?.status === 404 || stream === 'not-found') return 'not-found'
  if (error?.status === 403 || stream === 'forbidden') return 'forbidden'
  if (error !== null && !hasSession) return 'error'
  if (!hasSession) return 'loading'
  return stream === 'connecting' && !hasParts ? 'loading' : 'ready'
}

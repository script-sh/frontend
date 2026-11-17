'use client'

import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useSession } from '@/features/session'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  deleteSession,
  getSessions,
  renameSession,
  SESSIONS_PAGE,
  type Session,
} from '../api/assistant'
import { forgetChat, setPanelChat } from './store'

type SessionPages = InfiniteData<{ items: Session[] }, string | undefined>

export function useSessionList(workspaceId: string | null) {
  return useInfiniteQuery<
    { items: Session[] },
    ApiError,
    SessionPages,
    ReturnType<typeof queryKeys.assistantSessions>,
    string | undefined
  >({
    queryKey: queryKeys.assistantSessions(workspaceId ?? ''),
    queryFn: ({ pageParam }) => getSessions(workspaceId ?? '', pageParam),
    enabled: workspaceId !== null,
    initialPageParam: undefined,
    getNextPageParam: (last) =>
      last.items.length >= SESSIONS_PAGE ? last.items.at(-1)?.last_activity_at : undefined,
    refetchOnWindowFocus: true,
  })
}

function editPages(
  client: QueryClient,
  workspaceId: string,
  edit: (items: Session[]) => Session[],
): void {
  client.setQueryData<SessionPages>(queryKeys.assistantSessions(workspaceId), (cached) =>
    cached === undefined
      ? cached
      : { ...cached, pages: cached.pages.map((page) => ({ items: edit(page.items) })) },
  )
}

function dropSession(client: QueryClient, workspaceId: string, sessionId: string): void {
  editPages(client, workspaceId, (items) => items.filter((item) => item.id !== sessionId))
  client.removeQueries({ queryKey: queryKeys.assistantSession(sessionId) })
  client.removeQueries({ queryKey: queryKeys.assistantParts(sessionId) })
  forgetChat(sessionId)
}

export function useRenameSession(workspaceId: string) {
  const client = useQueryClient()
  return useMutation<Session, ApiError, { id: string; title: string }>({
    mutationFn: ({ id, title }) => renameSession(id, title),
    onSuccess: (renamed) => {
      editPages(client, workspaceId, (items) =>
        items.map((item) => (item.id === renamed.id ? renamed : item)),
      )
      client.setQueryData<Session>(queryKeys.assistantSession(renamed.id), renamed)
    },
    onError: (error, { id }) => {
      if (error.status === 404) dropSession(client, workspaceId, id)
    },
  })
}

export function useDeleteSession(workspaceId: string, activeId: string | null) {
  const client = useQueryClient()
  const router = useRouter()
  const session = useSession()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  return useMutation<void, ApiError, string>({
    mutationFn: deleteSession,
    onSuccess: (_, id) => {
      dropSession(client, workspaceId, id)
      if (id === activeId) {
        setPanelChat(userId, workspaceId, null)
        router.push(routes.assistant())
      }
    },
    onError: (error, id) => {
      if (error.status === 404) dropSession(client, workspaceId, id)
    },
  })
}

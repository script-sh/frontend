import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getSession, postMessage } from '../api/assistant'
import { EMPTY_PARTS, mergeParts } from './chat-parts'
import { done, person, session, tool } from './part-fixtures'
import { SESSION_POLL_MS, useChat } from './use-chat'

vi.mock('../api/assistant', async (original) => ({
  ...(await original<typeof import('../api/assistant')>()),
  getSession: vi.fn(),
  postMessage: vi.fn(),
}))

vi.mock('./chat-stream', async (original) => ({
  ...(await original<typeof import('./chat-stream')>()),
  watchChat: vi.fn(() => () => undefined),
}))

vi.mock('@/features/workspaces', () => ({
  useCurrentWorkspace: () => ({ current: { id: 'w' }, workspaces: [] }),
}))

vi.mock('@/shared/i18n/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))

const chat = session()

function wrapperFor(client: QueryClient) {
  return ({ children }: { children: ReactNode }): ReactNode => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

function newClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } })
}

beforeEach(() => {
  vi.mocked(getSession).mockResolvedValue(chat)
})

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

const context = { destination: 'playbooks', params: {} }

describe('send', () => {
  it('sends again once without the context when the server refuses it, and not a third time', async () => {
    const client = newClient()
    client.setQueryData(queryKeys.assistantSession(chat.id), chat)
    vi.mocked(postMessage)
      .mockRejectedValueOnce(new ApiError({ status: 422, code: 'invalid_context', message: '' }))
      .mockResolvedValueOnce({ seq: 5 })
    const { result } = renderHook(() => useChat(chat.id), { wrapper: wrapperFor(client) })

    let sent = false
    await act(async () => {
      sent = await result.current.send('hello', context)
    })

    expect(sent).toBe(true)
    expect(vi.mocked(postMessage).mock.calls.map((call) => call[2])).toEqual([context, null])
  })

  it('does not loop on a context refusal that survives dropping the context', async () => {
    const client = newClient()
    client.setQueryData(queryKeys.assistantSession(chat.id), chat)
    vi.mocked(postMessage).mockRejectedValue(
      new ApiError({ status: 422, code: 'invalid_context', message: '' }),
    )
    const { result } = renderHook(() => useChat(chat.id), { wrapper: wrapperFor(client) })

    await act(async () => {
      await result.current.send('hello', context)
    })

    expect(postMessage).toHaveBeenCalledTimes(2)
    expect(result.current.sendError?.code).toBe('invalid_context')
  })

  it('refetches the status after a refused model, so the composer drops the choice', async () => {
    const client = newClient()
    client.setQueryData(queryKeys.assistantSession(chat.id), chat)
    client.setQueryData(queryKeys.assistant(chat.workspace_id), { enabled: true })
    vi.mocked(postMessage).mockRejectedValue(
      new ApiError({ status: 422, code: 'ai_model_not_allowed', message: '' }),
    )
    const { result } = renderHook(() => useChat(chat.id), { wrapper: wrapperFor(client) })

    await act(async () => {
      await result.current.send('hello', null, {
        mode: 'normal',
        model: { provider_id: 'p', id: 'gone' },
      })
    })

    expect(result.current.sendError?.code).toBe('ai_model_not_allowed')
    expect(client.getQueryState(queryKeys.assistant(chat.workspace_id))?.isInvalidated).toBe(true)
  })

  it('marks the cached chat active when a message continues a paused one', async () => {
    const client = newClient()
    client.setQueryData(
      queryKeys.assistantSession(chat.id),
      session({ state: 'paused', pause_reason: 'session_cap' }),
    )
    vi.mocked(postMessage).mockResolvedValue({ seq: 3 })
    const { result } = renderHook(() => useChat(chat.id), { wrapper: wrapperFor(client) })

    await act(async () => {
      await result.current.send('again', null)
    })

    expect(
      client.getQueryData<ReturnType<typeof session>>(queryKeys.assistantSession(chat.id)),
    ).toMatchObject({ state: 'active', pause_reason: null })
    expect(result.current.working).toBe(true)
  })
})

describe('polling', () => {
  const seed = (client: QueryClient, raws: Parameters<typeof mergeParts>[1]) => {
    client.setQueryData(queryKeys.assistantSession(chat.id), chat)
    client.setQueryData(queryKeys.assistantParts(chat.id), mergeParts(EMPTY_PARTS, raws, 'history'))
  }

  it('refetches the session every 30 s while working and never when settled', async () => {
    vi.useFakeTimers()
    const working = newClient()
    seed(working, [person(1), tool(2, 1)])
    const first = renderHook(() => useChat(chat.id), { wrapper: wrapperFor(working) })
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(getSession).mockClear()
    await vi.advanceTimersByTimeAsync(SESSION_POLL_MS * 2 + 1_000)
    expect(getSession).toHaveBeenCalledTimes(2)

    first.unmount()
    const settled = newClient()
    seed(settled, [person(1), tool(2, 1), done(3, 1)])
    vi.mocked(getSession).mockClear()
    renderHook(() => useChat(chat.id), { wrapper: wrapperFor(settled) })
    await vi.advanceTimersByTimeAsync(SESSION_POLL_MS * 3)
    expect(getSession).not.toHaveBeenCalled()
  })
})

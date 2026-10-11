import type { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  __resetQueryClientForTests,
  createQueryClient,
  registerQueryClient,
} from '@/shared/lib/query/query-client'
import { accessTokenStore } from './access-token-store'

vi.mock('@/shared/lib/http/client', () => ({
  apiVoid: vi.fn(() => Promise.resolve(undefined)),
}))

const replace = vi.fn()

vi.mock('./router-registry', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSessionRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
}))

const SOMEONE_ELSES_DATA = ['playbook', 'pb-1']

let client: QueryClient

beforeEach(() => {
  client = createQueryClient()
  client.setQueryData(SOMEONE_ELSES_DATA, { title: 'Their playbook' })
  registerQueryClient(client)
  accessTokenStore.set({ access_token: 'live-token', expires_in: 900 })
})

afterEach(() => {
  __resetQueryClientForTests()
  accessTokenStore.clear()
  replace.mockReset()
})

describe('ending a session', () => {
  it('leaves nothing of the previous account readable in the cache', async () => {
    const { signOut } = await import('./sign-out')
    expect(client.getQueryData(SOMEONE_ELSES_DATA)).toBeDefined()

    await signOut()

    expect(client.getQueryData(SOMEONE_ELSES_DATA)).toBeUndefined()
    expect(accessTokenStore.get()).toBeNull()
  })

  it('clears the same two stores when the session ends without us asking', async () => {
    const { hardSignOut } = await import('./sign-out')

    hardSignOut()

    expect(client.getQueryData(SOMEONE_ELSES_DATA)).toBeUndefined()
    expect(accessTokenStore.get()).toBeNull()
    expect(replace).toHaveBeenCalledWith('/login?notice=session-ended')
  })
})

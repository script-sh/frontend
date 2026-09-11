import { beforeEach, describe, expect, it, vi } from 'vitest'
import { REFRESH_RETRY_WINDOW_MS, REFRESH_TIMEOUT_MS } from '@/shared/config/constants'
import {
  __resetRefreshLockForTests,
  noteAuthenticated,
  refreshOnce,
  registerAccessTokenStore,
} from './refresh-lock'

let clock = 0
const advance = (ms: number) => {
  clock += ms
}

const storedToken = { value: 'token', expiresAt: 0 }
const registerWorkingStore = () =>
  registerAccessTokenStore({
    get: () => storedToken,
    set: () => undefined,
    clear: () => undefined,
  })

const okResponse = () =>
  new Response(JSON.stringify({ access_token: 'token', expires_in: 900 }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const errorResponse = (status: number) =>
  new Response(JSON.stringify({ error: { code: 'invalid_refresh_token', message: '' } }), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const networkFailure = () => Promise.reject(new TypeError('Failed to fetch'))

const timeoutFailure = () => {
  advance(REFRESH_TIMEOUT_MS)
  return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'))
}

const expectRejection = async (promise: Promise<unknown>): Promise<void> => {
  await expect(promise).rejects.toBeDefined()
}

describe('refreshOnce', () => {
  beforeEach(() => {
    clock = 0
    __resetRefreshLockForTests(() => clock)
    registerWorkingStore()
  })

  it('permits a retry at the window edge and refuses one millisecond past it', async () => {
    const fetchMock = vi.fn(networkFailure)
    vi.stubGlobal('fetch', fetchMock)

    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)

    advance(REFRESH_RETRY_WINDOW_MS)
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(2)

    advance(1)
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('leaves no window after an attempt that timed out', async () => {
    const fetchMock = vi.fn(timeoutFailure)
    vi.stubGlobal('fetch', fetchMock)

    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)

    advance(1)
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('treats a clock that moved backwards as expired rather than fresh', async () => {
    const fetchMock = vi.fn(networkFailure)
    vi.stubGlobal('fetch', fetchMock)

    advance(1_000)
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)

    clock = 500
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('answers a later caller from the stored rejection without a second request', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(errorResponse(401)))
    vi.stubGlobal('fetch', fetchMock)

    const first = await refreshOnce().catch((error: unknown) => error)
    const second = await refreshOnce().catch((error: unknown) => error)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(second).toBe(first)
  })

  it('leaves no residual block when a refresh succeeds after the clock had already blocked', async () => {
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(errorResponse(401)))
      .mockImplementationOnce(() => Promise.resolve(okResponse()))
      .mockImplementationOnce(() => Promise.resolve(okResponse()))
    vi.stubGlobal('fetch', fetchMock)

    await expectRejection(refreshOnce())
    await expectRejection(refreshOnce())
    expect(fetchMock).toHaveBeenCalledTimes(1)

    noteAuthenticated()
    await expect(refreshOnce()).resolves.toBe(storedToken)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    advance(REFRESH_RETRY_WINDOW_MS * 10)
    await expect(refreshOnce()).resolves.toBe(storedToken)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('collapses concurrent callers in one document into a single request', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(okResponse()))
    vi.stubGlobal('fetch', fetchMock)

    const results = await Promise.all([refreshOnce(), refreshOnce(), refreshOnce()])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(new Set(results).size).toBe(1)
  })

  it('does not start the clock on a throttled response', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(errorResponse(429)))
    vi.stubGlobal('fetch', fetchMock)

    await expectRejection(refreshOnce())
    advance(REFRESH_RETRY_WINDOW_MS * 10)
    await expectRejection(refreshOnce())

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

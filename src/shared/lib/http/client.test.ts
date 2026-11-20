import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiPaths } from '@/shared/config/api-paths'
import { ApiError } from './api-error'
import { apiJson, apiStream, apiUpload, apiVoid, registerUnauthorizedHandler } from './client'
import { __resetRefreshLockForTests, registerAccessTokenStore } from './refresh-lock'

const liveToken = { value: 'live', expiresAt: Date.now() + 600_000 }

let signedOut = 0

const registerStore = (initial: typeof liveToken | null) => {
  let current = initial
  registerAccessTokenStore({
    get: () => current,
    set: (response) => {
      current = { value: response.access_token, expiresAt: Date.now() + response.expires_in * 1000 }
    },
    clear: () => {
      current = null
    },
  })
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const unauthorized = () => json({ error: { code: 'invalid_credentials', message: '' } }, 401)

const authHeaderOf = (call: unknown[] | undefined): string | undefined => {
  const init = call?.[1] as RequestInit | undefined
  return (init?.headers as Record<string, string> | undefined)?.Authorization
}

const pathOf = (call: unknown[]): string => String(call[0])

describe('api client', () => {
  beforeEach(() => {
    signedOut = 0
    __resetRefreshLockForTests()
    registerUnauthorizedHandler(() => {
      signedOut += 1
    })
  })

  it('sends a token only when the caller asked for authentication', async () => {
    registerStore(liveToken)
    const fetchMock = vi.fn(() => Promise.resolve(json({})))
    vi.stubGlobal('fetch', fetchMock)

    await apiJson({ path: apiPaths.session })
    await apiJson({ path: apiPaths.session, auth: 'optional' })
    await apiJson({ path: apiPaths.sessions, auth: 'required' })

    expect(authHeaderOf(fetchMock.mock.calls[0])).toBeUndefined()
    expect(authHeaderOf(fetchMock.mock.calls[1])).toBe('Bearer live')
    expect(authHeaderOf(fetchMock.mock.calls[2])).toBe('Bearer live')
  })

  it('replays a request once after a refresh and signs out if the replay also fails', async () => {
    registerStore(liveToken)
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(unauthorized()))
      .mockImplementationOnce(() =>
        Promise.resolve(json({ access_token: 'fresh', expires_in: 900 })),
      )
      .mockImplementationOnce(() => Promise.resolve(unauthorized()))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiJson({ path: apiPaths.sessions, auth: 'required' })).rejects.toBeInstanceOf(
      ApiError,
    )

    expect(
      fetchMock.mock.calls.map(pathOf).filter((p) => p.endsWith(apiPaths.sessions)),
    ).toHaveLength(2)
    expect(authHeaderOf(fetchMock.mock.calls[2])).toBe('Bearer fresh')
    expect(signedOut).toBe(1)
  })

  it('does not refresh, replay or sign out when the caller owns its own 401', async () => {
    registerStore(liveToken)
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(unauthorized()))
      .mockImplementationOnce(() => Promise.resolve(json({ authenticated: true, user: null })))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      apiVoid({
        path: apiPaths.passwordChange,
        method: 'POST',
        auth: 'required',
        retryOn401: false,
      }),
    ).rejects.toBeInstanceOf(ApiError)

    expect(fetchMock.mock.calls.some((call) => pathOf(call).endsWith(apiPaths.refresh))).toBe(false)
    expect(signedOut).toBe(0)
  })

  it('signs out when the probe says the session behind an ambiguous 401 is gone', async () => {
    registerStore(liveToken)
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(unauthorized()))
      .mockImplementationOnce(() => Promise.resolve(json({ authenticated: false, user: null })))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      apiVoid({
        path: apiPaths.passwordChange,
        method: 'POST',
        auth: 'required',
        retryOn401: false,
      }),
    ).rejects.toBeInstanceOf(ApiError)

    expect(signedOut).toBe(1)
  })

  it('does not sign anyone out when the refresh itself fails transiently', async () => {
    const failures: Array<() => Promise<Response>> = [
      () => Promise.reject(new TypeError('Failed to fetch')),
      () => Promise.resolve(json({ error: { code: 'too_many_requests', message: '' } }, 429)),
      () => Promise.resolve(json({ error: { code: 'internal_error', message: '' } }, 500)),
    ]

    for (const failure of failures) {
      __resetRefreshLockForTests()
      registerStore(null)
      vi.stubGlobal('fetch', vi.fn(failure))
      await expect(apiJson({ path: apiPaths.sessions, auth: 'required' })).rejects.toBeInstanceOf(
        ApiError,
      )
    }

    expect(signedOut).toBe(0)
  })
  it('does not abort a stream body that outlives the connect timeout once headers arrived', async () => {
    registerStore(liveToken)
    vi.useFakeTimers()
    try {
      let signal: AbortSignal | undefined
      vi.stubGlobal(
        'fetch',
        vi.fn((_url: string, init: RequestInit) => {
          signal = init.signal as AbortSignal
          return Promise.resolve(new Response('data: x\n\n', { status: 200 }))
        }),
      )
      const body = await apiStream({ path: apiPaths.sessions, auth: 'required' })
      await vi.advanceTimersByTimeAsync(60_000)
      expect(signal?.aborted).toBe(false)
      expect(body).toBeInstanceOf(ReadableStream)
    } finally {
      vi.useRealTimers()
    }
  })

  it('aborts a stream that never answers its headers', async () => {
    registerStore(liveToken)
    vi.useFakeTimers()
    try {
      vi.stubGlobal(
        'fetch',
        vi.fn(
          (_url: string, init: RequestInit) =>
            new Promise<Response>((_resolve, reject) => {
              init.signal?.addEventListener('abort', () =>
                reject(new DOMException('aborted', 'AbortError')),
              )
            }),
        ),
      )
      const pending = apiStream({ path: apiPaths.sessions, auth: 'required' })
      const settled = expect(pending).rejects.toBeInstanceOf(ApiError)
      await vi.advanceTimersByTimeAsync(15_001)
      await settled
    } finally {
      vi.useRealTimers()
    }
  })

  it('uploads a form without a Content-Type of its own and re-sends the same body after a refresh', async () => {
    registerStore(liveToken)
    const fetchMock = vi
      .fn<(url: string, init: RequestInit) => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(unauthorized()))
      .mockImplementationOnce(() =>
        Promise.resolve(json({ access_token: 'fresh', expires_in: 900 })),
      )
      .mockImplementationOnce(() => Promise.resolve(json({ text: 'hi', seconds: 1 })))
    vi.stubGlobal('fetch', fetchMock)
    const form = new FormData()
    form.append('audio', new Blob(['x']), 'dictation.webm')

    const result = await apiUpload<{ text: string }>({
      path: apiPaths.sessions,
      form,
      auth: 'required',
    })

    expect(result.text).toBe('hi')
    const uploads = fetchMock.mock.calls.filter((call) => pathOf(call).endsWith(apiPaths.sessions))
    expect(uploads).toHaveLength(2)
    for (const [, init] of uploads) {
      expect(init.body).toBe(form)
      expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined()
    }
  })

  it('tells an upload that ran out of time from a network failure and from the caller giving up', async () => {
    registerStore(liveToken)
    const hang = (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const abort = () => reject(new DOMException('aborted', 'AbortError'))
        if (init.signal?.aborted) abort()
        init.signal?.addEventListener('abort', abort)
      })
    vi.stubGlobal('fetch', vi.fn(hang))
    const form = new FormData()

    await expect(
      apiUpload({ path: apiPaths.sessions, form, auth: 'required', timeoutMs: 5 }),
    ).rejects.toMatchObject({ code: 'client_timeout' })

    const caller = new AbortController()
    const pending = apiUpload({
      path: apiPaths.sessions,
      form,
      auth: 'required',
      signal: caller.signal,
    })
    caller.abort()
    await expect(pending).rejects.toMatchObject({ code: 'timeout' })

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    await expect(
      apiUpload({ path: apiPaths.sessions, form, auth: 'required' }),
    ).rejects.toMatchObject({ code: 'network' })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiPaths } from '@/shared/config/api-paths'
import { registerUnauthorizedHandler } from '@/shared/lib/http/client'
import {
  __resetRefreshLockForTests,
  registerAccessTokenStore,
} from '@/shared/lib/http/refresh-lock'
import { postAccessToken } from './access-tokens'
import { postMfaSetup } from './mfa'
import { deleteIdentity } from './sign-in-methods'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const wrongProof = () => json({ error: { code: 'invalid_credentials', message: '' } }, 401)

let signedOut = 0

describe('calls that carry a proof of ownership', () => {
  beforeEach(() => {
    signedOut = 0
    __resetRefreshLockForTests()
    const token = { value: 'live', expiresAt: Date.now() + 600_000 }
    registerAccessTokenStore({ get: () => token, set: () => undefined, clear: () => undefined })
    registerUnauthorizedHandler(() => {
      signedOut += 1
    })
  })

  it('sends the proof as a JSON body on DELETE', async () => {
    const fetchMock = vi.fn((_url: string, _init: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await deleteIdentity('github', { code: '123456' })

    const init = fetchMock.mock.calls[0]?.[1]
    expect(init).toBeDefined()
    expect(init?.method).toBe('DELETE')
    expect(init?.body).toBe('{"code":"123456"}')
    expect(init?.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })

  it.each([
    ['disconnect', () => deleteIdentity('github', { password: 'x' })],
    ['two-factor setup', () => postMfaSetup({ password: 'x' })],
    ['token creation', () => postAccessToken('ci', { password: 'x' })],
  ])('a wrong proof on %s neither refreshes the session nor signs out', async (_, call) => {
    const fetchMock = vi
      .fn<(url: string) => Promise<Response>>()
      .mockImplementationOnce(() => Promise.resolve(wrongProof()))
      .mockImplementation(() => Promise.resolve(json({ authenticated: true, user: null })))
    vi.stubGlobal('fetch', fetchMock)

    await expect(call()).rejects.toMatchObject({ code: 'invalid_credentials' })

    expect(fetchMock.mock.calls.some((c) => c[0].endsWith(apiPaths.refresh))).toBe(false)
    expect(signedOut).toBe(0)
  })
})

import { apiPaths } from '@/shared/config/api-paths'
import {
  REFRESH_LOCK_NAME,
  REFRESH_RETRY_WINDOW_MS,
  REFRESH_TIMEOUT_MS,
} from '@/shared/config/constants'
import { env } from '@/shared/config/env'
import { ApiError } from './api-error'
import { normalizeError, normalizeThrown } from './normalize-error'
import { canSendRequestId, newRequestId } from './request-id'

export type AccessToken = { value: string; expiresAt: number }

export type AccessTokenStore = {
  get(): AccessToken | null
  set(response: { access_token: string; expires_in: number }): void
  clear(): void
}

let store: AccessTokenStore | null = null

export function registerAccessTokenStore(nextStore: AccessTokenStore): void {
  store = nextStore
}

export function peekAccessToken(): AccessToken | null {
  return store?.get() ?? null
}

function requireStore(): AccessTokenStore {
  if (store === null) {
    throw new Error(
      'AccessTokenStore is not registered. Import features/session before making an authenticated request.',
    )
  }
  return store
}

let monotonicNow: () => number = () => performance.now()

let inFlight: Promise<AccessToken> | null = null
let refreshBlocked: ApiError | null = null
let transientStartedAt: number | null = null

export function noteAuthenticated(): void {
  transientStartedAt = null
  refreshBlocked = null
}

function evaluateTerminalStates(): ApiError | null {
  if (refreshBlocked) return refreshBlocked

  if (transientStartedAt !== null) {
    const elapsed = monotonicNow() - transientStartedAt
    if (elapsed < 0 || elapsed > REFRESH_RETRY_WINDOW_MS) {
      refreshBlocked = new ApiError({ status: 0, code: 'refresh_abandoned', message: '' })
      return refreshBlocked
    }
  }

  return null
}

async function doRefresh(): Promise<AccessToken> {
  const issuedAt = monotonicNow()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REFRESH_TIMEOUT_MS)

  let response: Response
  try {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (canSendRequestId()) headers['X-Request-ID'] = newRequestId()

    response = await fetch(`${env.apiBase}${apiPaths.refresh}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      signal: controller.signal,
    })
  } catch (cause) {
    clearTimeout(timeoutId)
    transientStartedAt ??= issuedAt
    throw normalizeThrown(cause)
  }
  clearTimeout(timeoutId)

  if (!response.ok) {
    const error = await normalizeError(response)
    if (response.status === 401) {
      refreshBlocked = error
    } else if (response.status !== 429) {
      transientStartedAt ??= issuedAt
    }
    throw error
  }

  const body = (await response.json()) as { access_token: string; expires_in: number }
  const accessStore = requireStore()
  accessStore.set(body)
  noteAuthenticated()

  const token = accessStore.get()
  if (token === null) {
    throw new ApiError({ status: 0, code: 'malformed_response', message: '' })
  }
  return token
}

export function refreshOnce(): Promise<AccessToken> {
  if (inFlight) return inFlight

  const blocked = evaluateTerminalStates()
  if (blocked) return Promise.reject(blocked)

  inFlight = (async () => {
    if (typeof navigator !== 'undefined' && 'locks' in navigator) {
      return navigator.locks.request(REFRESH_LOCK_NAME, doRefresh)
    }
    return doRefresh()
  })().finally(() => {
    inFlight = null
  })

  return inFlight
}

export function __resetRefreshLockForTests(now?: () => number): void {
  inFlight = null
  refreshBlocked = null
  transientStartedAt = null
  store = null
  monotonicNow = now ?? (() => performance.now())
}

import type { ApiPath } from '@/shared/config/api-paths'
import { apiPaths } from '@/shared/config/api-paths'
import { env } from '@/shared/config/env'
import { ApiError } from './api-error'
import { normalizeError, normalizeThrown } from './normalize-error'
import { type AccessToken, peekAccessToken, refreshOnce } from './refresh-lock'
import { canSendRequestId, newRequestId } from './request-id'

export type AuthMode = 'none' | 'optional' | 'required'

export type ApiRequest = {
  path: ApiPath
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: AuthMode
  signal?: AbortSignal
  retryOn401?: boolean
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15_000
const EXCLUDED_FROM_INTERCEPTOR: ReadonlySet<ApiPath> = new Set([apiPaths.refresh, apiPaths.login])

let unauthorizedHandler: (() => void) | null = null

export function registerUnauthorizedHandler(fn: () => void): void {
  unauthorizedHandler = fn
}

function notifyUnauthorized(): void {
  unauthorizedHandler?.()
}

function notifyIfSessionEnding(error: ApiError): void {
  if (error.status === 401 || error.code === 'refresh_abandoned') {
    notifyUnauthorized()
  }
}

function mergeSignals(base: AbortSignal, extra: AbortSignal | undefined): AbortSignal {
  return extra ? AbortSignal.any([base, extra]) : base
}

function buildHeaders(req: ApiRequest): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (req.body !== undefined) headers['Content-Type'] = 'application/json'
  if (canSendRequestId()) headers['X-Request-ID'] = newRequestId()
  return headers
}

async function attachAuth(req: ApiRequest, headers: Record<string, string>): Promise<void> {
  const mode = req.auth ?? 'none'
  if (mode === 'none') return

  if (mode === 'optional') {
    const token = peekAccessToken()
    if (token) headers.Authorization = `Bearer ${token.value}`
    return
  }

  let token = peekAccessToken()
  if (token === null || Date.now() >= token.expiresAt) {
    token = await refreshOnce()
  }
  headers.Authorization = `Bearer ${token.value}`
}

async function send(req: ApiRequest, headers: Record<string, string>): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(req.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  const signal = mergeSignals(timeoutSignal, req.signal)

  const init: RequestInit = {
    method: req.method ?? 'GET',
    credentials: 'include',
    headers,
    signal,
    ...(req.body !== undefined ? { body: JSON.stringify(req.body) } : {}),
  }

  try {
    return await fetch(`${env.apiBase}${req.path}`, init)
  } catch (cause) {
    throw normalizeThrown(cause)
  }
}

async function resolveAmbiguous401(originalResponse: Response): Promise<ApiError> {
  const error = await normalizeError(originalResponse)
  const probe = await apiJson<{ authenticated: boolean }>({
    path: apiPaths.session,
    auth: 'optional',
  }).catch(() => null)
  if (probe !== null && !probe.authenticated) notifyUnauthorized()
  return error
}

async function refreshForRetry(): Promise<AccessToken> {
  try {
    return await refreshOnce()
  } catch (cause) {
    const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
    notifyIfSessionEnding(error)
    throw error
  }
}

async function performRequest(req: ApiRequest): Promise<Response> {
  const mode = req.auth ?? 'none'
  const headers = buildHeaders(req)

  if (mode === 'required') {
    try {
      await attachAuth(req, headers)
    } catch (cause) {
      const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
      notifyIfSessionEnding(error)
      throw error
    }
  } else {
    await attachAuth(req, headers)
  }

  const response = await send(req, headers)
  if (response.ok) return response

  if (response.status !== 401 || mode !== 'required') {
    throw await normalizeError(response)
  }

  const isExcluded = EXCLUDED_FROM_INTERCEPTOR.has(req.path)
  const wantsRetry = req.retryOn401 !== false && !isExcluded
  if (!wantsRetry) {
    throw await resolveAmbiguous401(response)
  }

  const refreshed = await refreshForRetry()
  const retryHeaders = buildHeaders(req)
  retryHeaders.Authorization = `Bearer ${refreshed.value}`

  const retryResponse = await send(req, retryHeaders)
  if (retryResponse.ok) return retryResponse

  if (retryResponse.status === 401) notifyUnauthorized()
  throw await normalizeError(retryResponse)
}

export async function apiJson<T>(req: ApiRequest): Promise<T> {
  const response = await performRequest(req)
  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError({ status: response.status, code: 'malformed_response', message: '' })
  }
}

export async function apiVoid(req: ApiRequest): Promise<void> {
  await performRequest(req)
}

export async function apiText(req: ApiRequest): Promise<string> {
  const response = await performRequest(req)
  return response.text()
}

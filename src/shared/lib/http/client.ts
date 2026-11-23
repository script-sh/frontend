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
  from?: 'api' | 'origin'
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  form?: FormData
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

const EVENT_STREAM = 'text/event-stream'

const urlOf = (req: ApiRequest): string =>
  `${req.from === 'origin' ? env.apiUrl : env.apiBase}${req.path}`

function buildHeaders(req: ApiRequest, accept = 'application/json'): Record<string, string> {
  const headers: Record<string, string> = { Accept: accept }
  if (req.body !== undefined && req.form === undefined) headers['Content-Type'] = 'application/json'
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

async function send(
  req: ApiRequest,
  headers: Record<string, string>,
  streaming: boolean,
): Promise<Response> {
  if (streaming) return sendStreaming(req, headers)
  const timeoutSignal = AbortSignal.timeout(req.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  const signal = mergeSignals(timeoutSignal, req.signal)

  const init: RequestInit = {
    method: req.method ?? 'GET',
    credentials: 'include',
    headers,
    signal,
    ...(req.form !== undefined
      ? { body: req.form }
      : req.body !== undefined
        ? { body: JSON.stringify(req.body) }
        : {}),
  }

  try {
    return await fetch(urlOf(req), init)
  } catch (cause) {
    if (req.form !== undefined && timeoutSignal.aborted && req.signal?.aborted !== true) {
      throw new ApiError({ status: 0, code: 'client_timeout', message: '' })
    }
    throw normalizeThrown(cause)
  }
}

async function sendStreaming(req: ApiRequest, headers: Record<string, string>): Promise<Response> {
  const connect = new AbortController()
  const timer = setTimeout(() => connect.abort(), req.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  const init: RequestInit = {
    method: req.method ?? 'GET',
    credentials: 'include',
    headers,
    signal: mergeSignals(connect.signal, req.signal),
  }
  try {
    return await fetch(urlOf(req), init)
  } catch (cause) {
    throw normalizeThrown(cause)
  } finally {
    clearTimeout(timer)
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

async function performRequest(req: ApiRequest, streaming = false): Promise<Response> {
  const mode = req.auth ?? 'none'
  const accept = streaming ? EVENT_STREAM : undefined
  const headers = buildHeaders(req, accept)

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

  const response = await send(req, headers, streaming)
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
  const retryHeaders = buildHeaders(req, accept)
  retryHeaders.Authorization = `Bearer ${refreshed.value}`

  const retryResponse = await send(req, retryHeaders, streaming)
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

export type UploadRequest = {
  path: ApiPath
  form: FormData
  auth: 'required'
  timeoutMs?: number
  signal?: AbortSignal
}

export async function apiUpload<T>(req: UploadRequest): Promise<T> {
  const response = await performRequest({ ...req, method: 'POST' })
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

export async function apiStream(req: ApiRequest): Promise<ReadableStream<Uint8Array>> {
  const response = await performRequest(req, true)
  if (response.body === null) {
    throw new ApiError({ status: response.status, code: 'malformed_response', message: '' })
  }
  return response.body
}

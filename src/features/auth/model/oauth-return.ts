import type { Href } from '@/shared/config/routes'
import type { Proof } from '@/shared/lib/http/proof'
import { safeNext } from '@/shared/lib/safe-next'
import {
  isOAuthProvider,
  type OAuthProvider,
  postOAuthLinkStart,
  postOAuthStart,
} from '../api/oauth'

export type OAuthIntent = 'sign_in' | 'link'

export type PendingOAuth = {
  provider: OAuthProvider
  intent: OAuthIntent
  next: Href | null
}

const KEY = 'sh:oauth'

function storage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function rememberOAuth(pending: PendingOAuth): void {
  try {
    storage()?.setItem(KEY, JSON.stringify(pending))
  } catch {
    return
  }
}

export function parsePendingOAuth(raw: string | null, provider: string): PendingOAuth | null {
  if (raw === null) return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  if (record.provider !== provider || !isOAuthProvider(provider)) return null
  if (record.intent !== 'sign_in' && record.intent !== 'link') return null
  const next = typeof record.next === 'string' ? safeNext(record.next) : null
  return { provider, intent: record.intent, next }
}

export function takePendingOAuth(provider: string): PendingOAuth | null {
  const store = storage()
  if (store === null) return null
  try {
    const raw = store.getItem(KEY)
    store.removeItem(KEY)
    return parsePendingOAuth(raw, provider)
  } catch {
    return null
  }
}

async function leave(
  provider: OAuthProvider,
  intent: OAuthIntent,
  next: Href | null,
  authorizeUrl: string,
): Promise<void> {
  rememberOAuth({ provider, intent, next })
  window.location.assign(authorizeUrl)
}

export async function leaveForProvider(provider: OAuthProvider, next: Href | null): Promise<void> {
  await leave(provider, 'sign_in', next, await postOAuthStart(provider))
}

export async function leaveToLinkProvider(provider: OAuthProvider, proof: Proof): Promise<void> {
  await leave(provider, 'link', null, await postOAuthLinkStart(provider, proof))
}

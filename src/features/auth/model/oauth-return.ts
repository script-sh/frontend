import type { Href } from '@/shared/config/routes'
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

export async function leaveForProvider(
  provider: OAuthProvider,
  intent: OAuthIntent,
  next: Href | null,
): Promise<void> {
  const url =
    intent === 'link' ? await postOAuthLinkStart(provider) : await postOAuthStart(provider)
  rememberOAuth({ provider, intent, next })
  window.location.assign(url)
}

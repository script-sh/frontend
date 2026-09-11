import { env } from '@/shared/config/env'

export function newRequestId(): string {
  return crypto.randomUUID()
}

export function canSendRequestId(): boolean {
  if (typeof window === 'undefined') return false
  return new URL(env.apiUrl).origin === window.location.origin
}

import type { AccessToken, AccessTokenStore } from '@/shared/lib/http/refresh-lock'

export type { AccessToken }

const EXPIRY_SAFETY_MARGIN_SECONDS = 30

let current: AccessToken | null = null
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) listener()
}

export const accessTokenStore: AccessTokenStore & { subscribe(listener: () => void): () => void } =
  {
    get() {
      return current
    },
    set(response) {
      current = {
        value: response.access_token,
        expiresAt: Date.now() + (response.expires_in - EXPIRY_SAFETY_MARGIN_SECONDS) * 1000,
      }
      notify()
    },
    clear() {
      current = null
      notify()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }

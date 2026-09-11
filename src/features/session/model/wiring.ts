import { registerUnauthorizedHandler } from '@/shared/lib/http/client'
import { registerAccessTokenStore } from '@/shared/lib/http/refresh-lock'
import { accessTokenStore } from './access-token-store'
import { hardSignOut } from './sign-out'

let wired = false

export function ensureSessionWiring(): void {
  if (wired) return
  wired = true
  registerAccessTokenStore(accessTokenStore)
  registerUnauthorizedHandler(hardSignOut)
}

export function __resetSessionWiringForTests(): void {
  wired = false
}

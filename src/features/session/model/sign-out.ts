import { apiPaths } from '@/shared/config/api-paths'
import { type LoginNotice, routes } from '@/shared/config/routes'
import { apiVoid } from '@/shared/lib/http/client'
import { getQueryClient } from '@/shared/lib/query/query-client'
import { accessTokenStore } from './access-token-store'
import { getSessionRouter } from './router-registry'

function clearLocalSession(): void {
  accessTokenStore.clear()
  getQueryClient()?.clear()
}

function goToLogin(notice?: LoginNotice): void {
  getSessionRouter()?.replace(routes.login(notice ? { notice } : undefined))
}

export async function signOut(options?: {
  notice?: LoginNotice
  callApi?: boolean
}): Promise<void> {
  if (options?.callApi ?? true) {
    await apiVoid({ path: apiPaths.logout, method: 'POST', auth: 'optional' }).catch(
      () => undefined,
    )
  }

  clearLocalSession()
  goToLogin(options?.notice)
}

export function hardSignOut(): void {
  clearLocalSession()
  goToLogin('session-ended')
}

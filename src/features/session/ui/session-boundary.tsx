'use client'

import { useRegisterSessionRouter } from '../model/router-registry'
import { useSession } from '../model/use-session'
import { ensureSessionWiring } from '../model/wiring'

export function SessionBoundary(): null {
  ensureSessionWiring()
  useRegisterSessionRouter()
  useSession()
  return null
}

'use client'

import { useMutation } from '@tanstack/react-query'
import type { ConsolePath } from '@/shared/config/console'
import { env } from '@/shared/config/env'
import { ApiError } from '@/shared/lib/http/api-error'
import { postHandoff } from '../api/workspaces'
import { consoleDestination } from './console-handoff'
import { asApiError } from './use-workspace-admin'

export type ConsoleTarget = { organizationId: string | null; next: ConsolePath | null }

export type OpenConsole = {
  open(target: ConsoleTarget): void
  pending: boolean
  error: ApiError | null
}

export function useOpenConsole(): OpenConsole {
  const handoff = useMutation({
    mutationFn: async (target: ConsoleTarget) => {
      const issued = await postHandoff(target.organizationId)
      const destination = consoleDestination(issued.url, env.consoleUrl, target.next)
      if (destination === null) {
        throw new ApiError({ status: 503, code: 'console_unavailable', message: '' })
      }
      return destination
    },
    onSuccess: (destination) => window.location.assign(destination),
    gcTime: 0,
  })
  return {
    open: (target) => handoff.mutate(target),
    pending: handoff.isPending,
    error: asApiError(handoff.error),
  }
}

'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { createQueryClient, registerQueryClient } from '@/shared/lib/query/query-client'

export function QueryProvider({ children }: { children: ReactNode }): ReactNode {
  const [client] = useState(() => {
    const instance = createQueryClient()
    registerQueryClient(instance)
    return instance
  })

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

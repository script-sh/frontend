'use client'

import { usePathname, useSearchParams } from '@/shared/i18n/navigation'
import type { ChatContext } from '../api/assistant'
import { contextOf } from './context'

export function usePageContext(): ChatContext | null {
  const pathname = usePathname()
  const search = useSearchParams()
  if (pathname === null) return null
  return contextOf(pathname, search ?? new URLSearchParams())
}

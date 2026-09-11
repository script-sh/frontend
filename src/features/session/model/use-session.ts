'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { noteAuthenticated } from '@/shared/lib/http/refresh-lock'
import { sessionQueryOptions, type UserResponse } from './session-query'

export type SessionStatus = 'unknown' | 'anonymous' | 'authenticated'

export type SessionState =
  | { status: 'unknown'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: UserResponse | null }

export function useSession(): SessionState {
  const query = useQuery(sessionQueryOptions)
  const authenticated = query.data?.authenticated === true

  useEffect(() => {
    if (authenticated) {
      noteAuthenticated()
    }
  }, [authenticated])

  if (query.isPending) {
    return { status: 'unknown', user: null }
  }

  if (authenticated) {
    return { status: 'authenticated', user: query.data?.user ?? null }
  }

  return { status: 'anonymous', user: null }
}

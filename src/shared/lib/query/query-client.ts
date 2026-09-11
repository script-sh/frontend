import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'

const MAX_SERVER_ERROR_RETRIES = 2

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 300_000,
        refetchOnWindowFocus: false,
        retry: (count, error) =>
          ApiError.is(error) && error.status >= 500 && count < MAX_SERVER_ERROR_RETRIES,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

let activeQueryClient: QueryClient | null = null

export function registerQueryClient(client: QueryClient): void {
  activeQueryClient = client
}

export function getQueryClient(): QueryClient | null {
  return activeQueryClient
}

export function __resetQueryClientForTests(): void {
  activeQueryClient = null
}

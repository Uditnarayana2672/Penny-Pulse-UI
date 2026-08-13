import { QueryClient } from '@tanstack/react-query'

import { ApiError } from '@/lib/apiClient'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Retrying a 401 or a validation failure only delays the real answer.
        if (error instanceof ApiError && error.status < 500) return false
        return failureCount < 2
      },
    },
    mutations: {
      retry: 0,
    },
  },
})

/** Query keys in one place so an invalidation after a save cannot miss a screen. */
export const queryKeys = {
  health: ['health'] as const,
  profile: ['profile'] as const,
}

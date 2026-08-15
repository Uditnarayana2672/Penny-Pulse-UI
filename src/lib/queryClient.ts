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
  categoryTemplates: ['category-templates'] as const,
  /** Keyed on its inputs: the preview is a pure function of them, so a cached answer for
   *  the same income and selection is always the right one. */
  budgetPreview: (incomeMinor: number, monthStartDay: number, templateKeys: string[]) =>
    ['budget-preview', incomeMinor, monthStartDay, [...templateKeys].sort().join(',')] as const,
  /** Keyed on kind and sort, because the server orders the list and the two orderings are
   *  genuinely different answers rather than the same data sorted twice. */
  categories: (kind: string, sort: string) => ['categories', kind, sort] as const,
}

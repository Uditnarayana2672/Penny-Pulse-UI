import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from 'react-router'

import { getMe } from '@/api/onboarding'
import { queryKeys } from '@/lib/queryClient'

/**
 * Gate for every screen that needs a profile to render.
 *
 * `/onboarding` deliberately sits outside this gate. Routing it through here would bounce a
 * brand-new user between the gate and the flow forever, which is the one bug this component
 * can cause.
 *
 * `ApiError.needsOnboarding` exists for the same purpose but reads a `403` from some other
 * endpoint. Asking `/me` is the direct question and gives a definite answer once, which the
 * whole authed tree can then share through the query cache.
 */
export function RequireOnboarded() {
  const me = useQuery({
    queryKey: queryKeys.profile,
    queryFn: ({ signal }) => getMe(signal),
  })

  // Blank rather than a spinner, matching RequireAuth: this resolves in one round trip and
  // a spinner that flashes reads as slower than nothing.
  if (me.isPending) return null

  if (me.isError) {
    return (
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-6">
        <h1 className="text-2xl font-semibold">Cannot reach Penny Pulse</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
          Nothing is lost — this is the app failing to load your data, not the data going
          missing.
        </p>
        <button
          type="button"
          onClick={() => void me.refetch()}
          className="mt-8 self-start text-sm font-medium text-brand underline"
        >
          Try again
        </button>
      </div>
    )
  }

  if (me.data.onboarding_required) return <Navigate to="/onboarding" replace />

  return <Outlet />
}

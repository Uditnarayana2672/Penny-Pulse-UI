import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from 'react-router'

import { getMe } from '@/api/onboarding'
import { ScreenError, ScreenLoading } from '@/components/ScreenState'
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

  // NOT blank. This used to `return null`, on the reasoning that one round trip resolves
  // faster than a spinner can usefully appear. That holds when the round trip succeeds and is
  // badly wrong when it fails: a backend whose database is unreachable takes ~3.7s to answer,
  // and the retry policy then tries again with a backoff, so `isPending` stays true for the
  // better part of ten seconds. A black screen for ten seconds is indistinguishable from a
  // broken app, and that is exactly how it got reported.
  if (me.isPending) return <ScreenLoading label="Loading your budget" />

  if (me.isError) {
    return (
      <ScreenError
        title="Cannot reach Penny Pulse"
        detail="Nothing is lost — this is the app failing to load your data, not the data going missing."
        onRetry={() => void me.refetch()}
      />
    )
  }

  if (me.data.onboarding_required) return <Navigate to="/onboarding" replace />

  return <Outlet />
}

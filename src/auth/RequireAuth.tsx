import { Navigate, Outlet, useLocation } from 'react-router'

import { useAuth } from '@/auth/useAuth'
import { ScreenLoading } from '@/components/ScreenState'

export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  // This one really does resolve in a frame or two — `getSession` reads local storage — but
  // it renders the same placeholder as the gate below it rather than nothing, so a slow
  // token refresh cannot produce the black screen this app has already been reported for.
  if (loading) return <ScreenLoading label="Signing you in" />

  if (session === null) {
    return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}

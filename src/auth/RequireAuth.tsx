import { Navigate, Outlet, useLocation } from 'react-router'

import { useAuth } from '@/auth/useAuth'

export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  // Blank rather than a spinner: the session resolves from local storage in a frame or
  // two, and a spinner that flashes reads as slower than nothing.
  if (loading) return null

  if (session === null) {
    return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}

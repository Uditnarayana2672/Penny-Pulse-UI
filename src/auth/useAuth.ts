import { useContext } from 'react'

import { AuthContext } from '@/auth/authContext'
import type { AuthState } from '@/auth/authContext'

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (context === null) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

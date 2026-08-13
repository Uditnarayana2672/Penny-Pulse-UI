import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'

export interface AuthState {
  session: Session | null
  loading: boolean
  signOut: () => Promise<void>
}

/** In its own module so AuthProvider.tsx exports a component and nothing else —
 *  otherwise Fast Refresh remounts the whole tree on every edit to this file. */
export const AuthContext = createContext<AuthState | null>(null)

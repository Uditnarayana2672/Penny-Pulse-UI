import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** False until `.env.local` is filled in. Checked once at the top of the app so a
 *  missing key produces a readable screen rather than a white page and a stack trace. */
export const supabaseConfigured = Boolean(url && anonKey)

/**
 * Supabase is used for authentication only.
 *
 * This client never reads or writes a table (decision D1). Every row this app shows
 * came through the FastAPI backend, because that is where tenancy, money rules and
 * authorization are enforced — the anon key ships inside this bundle and is worthless
 * by design.
 */
export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'unset', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

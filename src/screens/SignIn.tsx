import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'

import { useAuth } from '@/auth/useAuth'
import { supabase } from '@/lib/supabase'

type Mode = 'password' | 'magic-link'
type Status = 'idle' | 'working' | 'link-sent'

/** Supabase returns a stable `code`; the copy is ours. Branching on `message` breaks
 *  the first time they reword it. */
function messageFor(code: string | undefined, status: number | undefined): string {
  switch (code) {
    case 'invalid_credentials':
      // Deliberately does not say which half was wrong — that would confirm to anyone
      // holding a list of emails which ones have accounts here.
      return 'That email and password do not match.'
    case 'email_not_confirmed':
      return 'This account has not been confirmed yet.'
    case 'user_not_found':
      return 'No account for that email.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Wait a minute, then try again.'
    case 'validation_failed':
      return 'Check the email address.'
    // What Supabase actually returns for an unknown address once shouldCreateUser is
    // false — not `signup_disabled`, which is the project-wide setting.
    case 'otp_disabled':
    case 'signup_disabled':
      return 'That email has no account here.'
    default:
      if (status === undefined || status === 0) return 'Could not reach the server.'
      return 'Something went wrong. Try again.'
  }
}

/** Only ever return an in-app path. A `from` of `https://elsewhere/` would otherwise
 *  turn the login redirect into an open redirect. */
function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export function SignIn() {
  const { session } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  // RequireAuth records where the user was heading; send them back there, not home.
  const returnTo = safeReturnPath((location.state as { from?: unknown } | null)?.from)

  if (session !== null) return <Navigate to={returnTo} replace />

  const working = status === 'working'

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setStatus('working')
    setError(null)

    if (mode === 'password') {
      // On success this does nothing visible: onAuthStateChange updates AuthProvider,
      // this component re-renders with a session, and the Navigate above takes over.
      const { error: failure } = await supabase.auth.signInWithPassword({ email, password })
      if (failure) {
        setError(messageFor(failure.code, failure.status))
        setStatus('idle')
      }
      return
    }

    const { error: failure } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // Four users, all added by hand in the dashboard. Left at the default, a magic
        // link to any address silently creates an account.
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin,
      },
    })
    if (failure) {
      setError(messageFor(failure.code, failure.status))
      setStatus('idle')
      return
    }
    setStatus('link-sent')
  }

  const switchTo = (next: Mode) => {
    setMode(next)
    setStatus('idle')
    setError(null)
  }

  if (status === 'link-sent') {
    return (
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-6">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
          A sign-in link is on its way to <span className="font-medium">{email}</span>. It
          expires in an hour.
        </p>
        <button
          type="button"
          onClick={() => switchTo('password')}
          className="mt-8 self-start text-sm font-medium text-brand underline"
        >
          Use a password instead
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="text-2xl font-semibold">Penny Pulse</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        Sign in to keep logging.
      </p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="email"
            enterKeyHint={mode === 'password' ? 'next' : 'send'}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="rounded-xl border px-4 py-3 text-base outline-none focus:border-brand"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
          />
        </div>

        {mode === 'password' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={revealed ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="go"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border py-3 pr-16 pl-4 text-base outline-none focus:border-brand"
                style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
              />
              <button
                type="button"
                onClick={() => setRevealed((current) => !current)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-sm font-medium"
                style={{ color: 'var(--text-muted)' }}
                aria-label={revealed ? 'Hide password' : 'Show password'}
              >
                {revealed ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
        )}

        {error !== null && (
          <p role="alert" className="text-sm text-spend">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={working}
          aria-busy={working}
          className="mt-2 rounded-xl bg-brand px-4 py-3 font-medium text-on-brand disabled:opacity-60"
        >
          {working
            ? mode === 'password'
              ? 'Signing in…'
              : 'Sending…'
            : mode === 'password'
              ? 'Sign in'
              : 'Send magic link'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => switchTo(mode === 'password' ? 'magic-link' : 'password')}
        className="mt-6 self-center text-sm font-medium text-brand underline"
      >
        {mode === 'password' ? 'Email me a link instead' : 'Use a password instead'}
      </button>

      <p className="mt-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Accounts are created by hand. There is no sign-up.
      </p>
    </div>
  )
}

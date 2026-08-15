import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'

import { useAuth } from '@/auth/useAuth'
import { ErrorNote } from '@/components/ScreenState'
import { supabase } from '@/lib/supabase'

type Mode = 'sign-in' | 'sign-up'
type Status = 'idle' | 'working' | 'link-sent' | 'confirm-email'

/** Supabase's OAuth ids, paired with the Tabler glyph the prototype uses for each. */
const PROVIDERS = [
  { id: 'google', label: 'Google', icon: 'ti-brand-google' },
  { id: 'facebook', label: 'Facebook', icon: 'ti-brand-facebook' },
] as const

const MINIMUM_PASSWORD_LENGTH = 8

/** Supabase returns a stable `code`; the copy is ours. Branching on `message` breaks the
 *  first time they reword it (rule 5 in CLAUDE.md). */
function messageFor(code: string | undefined, status: number | undefined): string {
  switch (code) {
    case 'invalid_credentials':
      // Deliberately does not say which half was wrong — that would confirm to anyone
      // holding a list of emails which ones have accounts here.
      return 'That email and password do not match.'
    case 'email_not_confirmed':
      return 'This account has not been confirmed yet. Check your email for the link.'
    case 'user_already_exists':
    case 'email_exists':
      return 'That email already has an account. Sign in instead.'
    case 'weak_password':
      return 'Passwords are at least 8 characters. Length beats symbols.'
    case 'user_not_found':
      return 'No account for that email.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Wait a minute, then try again.'
    case 'validation_failed':
      return 'Check the email address.'
    case 'signup_disabled':
      return 'New accounts are turned off for this project.'
    // What Supabase returns for an unknown address once shouldCreateUser is false.
    case 'otp_disabled':
      return 'That email has no account here. Create one below.'
    case 'provider_disabled':
      return 'That sign-in method is not enabled for this project yet.'
    default:
      if (status === undefined || status === 0) return 'Could not reach the server.'
      return 'Something went wrong. Try again.'
  }
}

/** Only ever return an in-app path. A `from` of `https://elsewhere/` would otherwise turn
 *  the login redirect into an open redirect. */
function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

/** The prototype's mark: two nested rounded squares with a pulse traced through the front. */
function Wordmark() {
  return (
    <div className="flex flex-col items-center">
      <svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true">
        <rect
          x="4"
          y="4"
          width="46"
          height="46"
          rx="15"
          fill="none"
          stroke="#F2F2F3"
          strokeWidth="2.2"
          opacity="0.38"
        />
        <rect x="14" y="14" width="46" height="46" rx="15" fill="#F2F2F3" />
        <path
          d="M22 38 L30 38 L34 29 L40 47 L44 38 L52 38"
          fill="none"
          stroke="#0E0E10"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="mt-3.5 text-[19px] font-semibold tracking-[0.02em]">Penny Pulse</span>
      <span
        className="mt-1.5 text-[10px] tracking-[0.14em] uppercase"
        style={{ color: 'var(--text-muted)' }}
      >
        Every rupee has a pulse
      </span>
    </div>
  )
}

export function SignIn() {
  const { session } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  // RequireAuth records where the user was heading; send them back there, not home.
  const returnTo = safeReturnPath((location.state as { from?: unknown } | null)?.from)

  if (session !== null) return <Navigate to={returnTo} replace />

  const signingUp = mode === 'sign-up'
  const working = status === 'working'

  const reset = (next: Mode) => {
    setMode(next)
    setStatus('idle')
    setError(null)
  }

  /** The prototype's two client-side checks, with its exact wording. */
  const localComplaint = (): string | null => {
    if (email.indexOf('@') < 1 || !email.includes('.')) {
      return 'Enter an email address you can actually receive mail at.'
    }
    if (password.length < MINIMUM_PASSWORD_LENGTH) {
      return 'Passwords are at least 8 characters. Length beats symbols.'
    }
    return null
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const complaint = localComplaint()
    if (complaint !== null) {
      setError(complaint)
      return
    }

    setStatus('working')
    setError(null)

    if (signingUp) {
      const { data, error: failure } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      })
      if (failure) {
        setError(messageFor(failure.code, failure.status))
        setStatus('idle')
        return
      }
      // With email confirmation on, Supabase returns a user and no session. Saying
      // "signed in" here would be a lie the next screen immediately contradicts.
      if (data.session === null) {
        setStatus('confirm-email')
        return
      }
      // Session present: onAuthStateChange updates AuthProvider and the Navigate above
      // takes over on the next render.
      return
    }

    const { error: failure } = await supabase.auth.signInWithPassword({ email, password })
    if (failure) {
      setError(messageFor(failure.code, failure.status))
      setStatus('idle')
    }
  }

  const sendMagicLink = async () => {
    if (email.indexOf('@') < 1 || !email.includes('.')) {
      setError('Add your email first and I will send a link instead.')
      return
    }

    setStatus('working')
    setError(null)
    const { error: failure } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // Creating an account is an explicit choice on this screen, so a link never makes
        // one silently — except when the user is already asking to sign up.
        shouldCreateUser: signingUp,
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

  const signInWith = async (provider: (typeof PROVIDERS)[number]['id']) => {
    setStatus('working')
    setError(null)
    const { error: failure } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    })
    // On success the browser leaves for the provider, so reaching here at all is a failure.
    if (failure) {
      setError(messageFor(failure.code, failure.status))
      setStatus('idle')
    }
  }

  if (status === 'confirm-email') {
    return (
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6">
        <i className="ti ti-mail-check text-[22px]" style={{ color: 'var(--text-dim)' }} />
        <h1 className="mt-4 text-[26px] leading-tight font-medium tracking-[-0.025em]">
          Confirm your email.
        </h1>
        <p className="mt-2.5 text-[13px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          The account is created. Open the link we sent to{' '}
          <span style={{ color: 'var(--text)' }}>{email}</span> and you will land back here
          signed in.
        </p>
        <button
          type="button"
          onClick={() => reset('sign-in')}
          className="mt-7 self-start text-[13px]"
          style={{ borderBottom: '0.5px solid rgb(255 255 255 / 0.3)' }}
        >
          Back to sign in
        </button>
      </div>
    )
  }

  if (status === 'link-sent') {
    return (
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6">
        <i className="ti ti-send text-[22px]" style={{ color: 'var(--text-dim)' }} />
        <h1 className="mt-4 text-[26px] leading-tight font-medium tracking-[-0.025em]">
          Check your email.
        </h1>
        <p className="mt-2.5 text-[13px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Link sent to <span style={{ color: 'var(--text)' }}>{email}</span> · expires in 15
          minutes.
        </p>
        <button
          type="button"
          onClick={() => reset(mode)}
          className="mt-7 self-start text-[13px]"
          style={{ borderBottom: '0.5px solid rgb(255 255 255 / 0.3)' }}
        >
          Use a password instead
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-5.5 pt-9 pb-10">
      <Wordmark />

      <h1 className="mt-7 text-[26px] leading-tight font-medium tracking-[-0.025em]">
        {signingUp ? 'Start in four steps.' : 'Welcome back to your pulse.'}
      </h1>
      <p className="mt-2.5 text-[13px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        {signingUp
          ? 'No tour and no sample data. Nothing is saved until the last step, so backing out leaves nothing behind.'
          : 'Your budget month, your categories, your streak — picked up exactly where you left them.'}
      </p>

      <form onSubmit={submit} className="mt-7" noValidate>
        <label
          htmlFor="email"
          className="block text-[10.5px] tracking-[0.06em] uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Email
        </label>
        <div
          className="mt-2 flex items-center gap-2.5 rounded-xl px-3.5 py-3"
          style={{ background: 'var(--surface-soft)', border: '0.5px solid var(--border-strong)' }}
        >
          <i className="ti ti-mail text-[16px]" style={{ color: 'var(--text-muted)' }} />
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
            enterKeyHint="next"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@email.com"
            className="w-full bg-transparent text-[14px] outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>

        <label
          htmlFor="password"
          className="mt-4.5 block text-[10.5px] tracking-[0.06em] uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          {signingUp ? 'Create a password' : 'Password'}
        </label>
        <div
          className="mt-2 flex items-center gap-2.5 rounded-xl px-3.5 py-3"
          style={{ background: 'var(--surface-soft)', border: '0.5px solid var(--border-strong)' }}
        >
          <i className="ti ti-lock text-[16px]" style={{ color: 'var(--text-muted)' }} />
          <input
            id="password"
            name="password"
            type={revealed ? 'text' : 'password'}
            required
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            enterKeyHint="go"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="w-full bg-transparent text-[14px] outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={() => setRevealed((current) => !current)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="leading-none"
            style={{ color: 'var(--text-muted)' }}
          >
            <i className={revealed ? 'ti ti-eye-off text-[16px]' : 'ti ti-eye text-[16px]'} />
          </button>
        </div>
        <p className="mt-2 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          {signingUp ? 'At least 8 characters' : 'Forgot it? Use the email link below.'}
        </p>

        {error !== null && <ErrorNote>{error}</ErrorNote>}

        <button
          type="submit"
          disabled={working}
          aria-busy={working}
          className="mt-5 w-full rounded-xl bg-brand py-3.5 text-[15px] font-medium text-on-brand disabled:opacity-40"
        >
          {working ? 'Working…' : signingUp ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        onClick={sendMagicLink}
        disabled={working}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[13px] disabled:opacity-40"
        style={{ border: '0.5px solid var(--border)', color: 'var(--text-dim)' }}
      >
        <i className="ti ti-send text-[15px]" />
        Email me a sign-in link instead
      </button>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1" style={{ background: 'var(--border)' }} />
        <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          or
        </span>
        <span className="h-px flex-1" style={{ background: 'var(--border)' }} />
      </div>

      <div className="flex gap-2">
        {PROVIDERS.map((provider) => (
          <button
            key={provider.id}
            type="button"
            onClick={() => void signInWith(provider.id)}
            disabled={working}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[13px] disabled:opacity-40"
            style={{ border: '0.5px solid var(--border-strong)', color: 'var(--text-dim)' }}
          >
            <i className={`ti ${provider.icon} text-[15px]`} />
            {provider.label}
          </button>
        ))}
      </div>

      <p className="mt-8 text-center text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
        {signingUp ? 'Already have an account?' : 'New here?'}{' '}
        <button
          type="button"
          onClick={() => reset(signingUp ? 'sign-in' : 'sign-up')}
          style={{ color: 'var(--text)', borderBottom: '0.5px solid rgb(255 255 255 / 0.3)' }}
        >
          {signingUp ? 'Sign in' : 'Create one'}
        </button>
      </p>
    </div>
  )
}

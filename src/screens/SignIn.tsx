import { useState } from 'react'
import { Navigate } from 'react-router'

import { useAuth } from '@/auth/useAuth'
import { supabase } from '@/lib/supabase'

export function SignIn() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  if (session !== null) return <Navigate to="/" replace />

  const sendMagicLink = async (event: React.FormEvent) => {
    event.preventDefault()
    setStatus('sending')
    const { error } = await supabase.auth.signInWithOtp({ email })
    setStatus(error ? 'failed' : 'sent')
  }

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">Penny Pulse</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        Sign in to keep logging.
      </p>

      <form onSubmit={sendMagicLink} className="mt-8 flex flex-col gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="rounded-xl border px-4 py-3 text-base outline-none"
          style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className="rounded-xl bg-brand px-4 py-3 font-medium text-white disabled:opacity-60"
        >
          {status === 'sending' ? 'Sending…' : 'Send magic link'}
        </button>
      </form>

      {status === 'sent' && (
        <p className="mt-4 text-sm" style={{ color: 'var(--text-muted)' }}>
          Check your email for the link.
        </p>
      )}
      {status === 'failed' && (
        <p className="mt-4 text-sm text-spend">That did not work. Try again.</p>
      )}
    </div>
  )
}

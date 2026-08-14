/** Step 1. Carries the reassurance the rest of the flow depends on.
 *
 *  The prototype's first step is an email and OAuth form — a sign-*up* screen. Supabase owns
 *  identity and `SignIn` already did that, so this shows the account you are already in and
 *  keeps the promise that nothing is written until the end. */
export function WelcomeStep({ email }: { email: string | null }) {
  return (
    <div>
      <h1 className="mt-2.5 text-2xl leading-tight font-medium tracking-tight">
        Five steps, then you log something real.
      </h1>
      <p className="mt-2.5 text-[13px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        No tour, no sample data. Nothing is saved until the last step, so backing out leaves
        nothing behind.
      </p>

      <div className="mt-7">
        <div
          className="mb-2 text-[10.5px] tracking-widest uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Signed in as
        </div>
        <div
          className="flex items-center gap-2.5 rounded-xl border px-3.5 py-3"
          style={{ borderColor: 'var(--border-strong)', background: 'var(--surface-soft)' }}
        >
          <i className="ti ti-mail text-base" style={{ color: 'var(--text-muted)' }} />
          <span className="flex-1 truncate text-sm">{email ?? 'your account'}</span>
          <i className="ti ti-check text-base" style={{ color: 'var(--color-income)' }} />
        </div>
      </div>
    </div>
  )
}

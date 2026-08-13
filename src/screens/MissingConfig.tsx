export function MissingConfig() {
  return (
    <div className="mx-auto max-w-md px-6 pt-16">
      <h1 className="text-lg font-semibold">Not configured yet</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
        Copy <code>.env.example</code> to <code>.env.local</code> and fill in{' '}
        <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart
        the dev server.
      </p>
    </div>
  )
}

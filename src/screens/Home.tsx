import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'

import { getHealth } from '@/api/health'
import { ScreenHeader } from '@/components/ScreenHeader'
import { queryKeys } from '@/lib/queryClient'

export function Home() {
  const health = useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => getHealth(signal),
  })

  return (
    <>
      <ScreenHeader
        title="Home"
        subtitle="Safe to spend, forecast, at-risk categories"
        action={
          <Link to="/settings" className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Settings
          </Link>
        }
      />

      <section
        className="rounded-2xl border p-4"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
      >
        <p className="text-xs tracking-wide uppercase" style={{ color: 'var(--text-muted)' }}>
          Backend
        </p>
        <p className="numeric mt-1 text-lg">
          {health.isPending && 'checking…'}
          {health.isError && 'unreachable'}
          {health.isSuccess && health.data.status}
        </p>
        <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          Delete this card once the first real Home number lands. It exists to prove the
          query client, the API client and the dev proxy are wired to FastAPI.
        </p>
      </section>
    </>
  )
}

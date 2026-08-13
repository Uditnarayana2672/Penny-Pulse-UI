import { ScreenHeader } from '@/components/ScreenHeader'

/** Shell only in v1. The chart set (FR-107) is still open, and `analysis_block` is
 *  seeded with a placeholder set so settling it stays a data change, not a rewrite. */
export function Analysis() {
  return (
    <>
      <ScreenHeader title="Analysis" subtitle="Shell in v1" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Charts arrive in Phase 2, after the 21-day gate.
      </p>
    </>
  )
}

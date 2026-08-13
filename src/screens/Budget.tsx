import { ScreenHeader } from '@/components/ScreenHeader'

/** Limits, live unallocated, bucket rollups, pace markers, rollover, flexibility,
 *  "Not budgeted", auto-carry. */
export function Budget() {
  return (
    <>
      <ScreenHeader title="Budget" subtitle="Limits, buckets and pace" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Days 9–10 of the build.
      </p>
    </>
  )
}

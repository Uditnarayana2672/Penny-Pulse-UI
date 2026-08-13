import { ScreenHeader } from '@/components/ScreenHeader'

/** Month view, day groups with day totals, header reading `logged N of M days`,
 *  tap a row for edit / delete / duplicate. Notes render here (D2) but there is no
 *  search field in v1 (D4). Pagination is a cursor on `(occurred_at, id)`. */
export function Records() {
  return (
    <>
      <ScreenHeader title="Records" subtitle="Every transaction, grouped by day" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Days 7–8 of the build.
      </p>
    </>
  )
}

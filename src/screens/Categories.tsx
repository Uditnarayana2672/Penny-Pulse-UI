import { ScreenHeader } from '@/components/ScreenHeader'

/** 12 expense + 4 income categories, each in a bucket. Reorder, rename, hide. */
export function Categories() {
  return (
    <>
      <ScreenHeader title="Categories" subtitle="The 12-grid behind the keypad" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Days 1–2 of the build.
      </p>
    </>
  )
}

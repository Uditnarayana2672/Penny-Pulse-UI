import { ScreenHeader } from '@/components/ScreenHeader'

/** Income → categories → accounts → seeded budget → **first logged expense**.
 *
 *  The accounts step (D3) names 2–3 accounts, is skippable and defaults to Cash. It
 *  sits after categories and before the first logged expense. Reaching this screen at
 *  all means the API answered `403 onboarding_required`. */
export function Onboarding() {
  return (
    <div className="mx-auto max-w-md px-4 pt-8">
      <ScreenHeader title="Set up Penny Pulse" subtitle="Four steps, then log something" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Day 13 of the build.
      </p>
    </div>
  )
}

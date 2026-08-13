import { useNavigate } from 'react-router'

/**
 * The entry screen — 95% of usage, target under five seconds, stopwatched.
 *
 * Keypad is `7 8 9 / 4 5 6 / 1 2 3 / 00 0 . / + − =` (decision D5: `00` and `=`
 * replace `×` and `÷`). Under the amount sits a single-line note that is visible and
 * tappable but **never focused on open** (D2) — focusing it swaps the calculator keypad
 * for the OS keyboard, and that mode switch is the biggest threat to the five seconds.
 * The account chip and the WANTS-only `why` chip share one row above the keypad.
 * A "Nothing today" link sits near Save (D6).
 */
export function AddTransaction() {
  const navigate = useNavigate()

  return (
    <div className="flex h-full flex-col">
      <header className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => navigate(-1)} className="text-sm">
          Cancel
        </button>
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Add
        </span>
        <span className="w-12" />
      </header>

      <div className="numeric flex-1 pt-8 text-right text-5xl">₹0</div>

      <p className="pb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
        Amount → category grid → Save. Build this before anything else on this screen.
      </p>
    </div>
  )
}

import type { ReactNode } from 'react'

interface OnboardingChromeProps {
  stepNumber: number
  totalSteps: number
  /** Null on the first step, where there is nowhere back to go inside the flow. */
  onBack: (() => void) | null
  ctaLabel: string
  ctaDisabled: boolean
  ctaBusy: boolean
  onCta: () => void
  /** Shown just above the button, for why it is disabled or what it will do. */
  hint: string | null
  children: ReactNode
}

/** Back arrow, progress, scrolling body, one primary action pinned to the bottom.
 *
 *  The action stays in the same place on every step: it is tapped four times in a row, and
 *  a button that moves is a button that gets mis-tapped. */
export function OnboardingChrome({
  stepNumber,
  totalSteps,
  onBack,
  ctaLabel,
  ctaDisabled,
  ctaBusy,
  onCta,
  hint,
  children,
}: OnboardingChromeProps) {
  return (
    <div className="mx-auto flex h-full max-w-md flex-col">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-center gap-3">
          {onBack !== null && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="text-lg leading-none"
              style={{ color: 'var(--text-dim)' }}
            >
              <i className="ti ti-arrow-left" />
            </button>
          )}
          <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
            Step {stepNumber} of {totalSteps}
          </span>
        </div>
        <div
          className="mt-3 h-0.5 overflow-hidden rounded-full"
          style={{ background: 'var(--border)' }}
          role="progressbar"
          aria-valuenow={stepNumber}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${(stepNumber / totalSteps) * 100}%`,
              background: 'var(--text)',
            }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-2 pb-4">{children}</div>

      <div className="safe-bottom px-4 pt-2.5 pb-6">
        {hint !== null && (
          <p
            className="mb-2 text-center text-[11.5px] leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
          >
            {hint}
          </p>
        )}
        <button
          type="button"
          onClick={onCta}
          disabled={ctaDisabled}
          aria-busy={ctaBusy}
          className="w-full rounded-xl bg-brand py-3.5 text-[15px] font-medium text-on-brand disabled:opacity-40"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  )
}

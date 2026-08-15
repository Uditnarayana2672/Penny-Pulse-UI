/** Loading, error and inline-error states.
 *
 *  These exist because their absence was a real bug: `Onboarding` rendered `null` while its
 *  queries were pending and then fell through with `undefined` data when they failed, so a
 *  backend that was down produced a blank page and then a screen with no categories in it.
 *
 *  The prototype defines no loading or error screens — it holds all its state in memory and
 *  never fails — so the visual language here is borrowed from its login error box: a
 *  hairline-bordered panel, a `ti-alert-triangle`, and text at 12px.
 */
import type { ReactNode } from 'react'

/** Quiet placeholder while a screen's first query is in flight.
 *
 *  Deliberately not a spinner. Most of these resolve in well under a second on a local
 *  network, and a spinner that flashes for 200ms reads as a glitch.
 */
export function ScreenLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <div
      className="mx-auto flex h-full max-w-md items-center justify-center px-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-6 w-6 animate-pulse rounded-full"
          style={{ background: 'var(--surface-raised)' }}
        />
        <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
      </div>
    </div>
  )
}

interface ScreenErrorProps {
  title: string
  /** What the user can do about it. Never a raw server message. */
  detail: string
  onRetry: () => void
  retryLabel?: string
  /** A secondary way out, for when retrying is not the answer. */
  children?: ReactNode
}

/** A whole screen that could not load, with a way to try again.
 *
 *  `detail` is our copy, never `error.message`: the server's message is for logs, and
 *  `.claude/rules/api.md` is explicit that the client owns its own wording.
 */
export function ScreenError({
  title,
  detail,
  onRetry,
  retryLabel = 'Try again',
  children,
}: ScreenErrorProps) {
  return (
    <div className="mx-auto flex h-full max-w-md flex-col justify-center px-6" role="alert">
      <div className="flex items-start gap-2.5">
        <i className="ti ti-alert-triangle text-[17px]" style={{ color: 'var(--text-dim)' }} />
        <div>
          <h1 className="text-[17px] font-medium">{title}</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {detail}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 w-full rounded-xl bg-brand py-3.5 text-[15px] font-medium text-on-brand"
      >
        {retryLabel}
      </button>

      {children}
    </div>
  )
}

/** An inline error inside a form, matching the prototype's login error panel. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-3.5 flex items-start gap-2.5 rounded-xl px-3 py-2.5"
      style={{ border: '0.5px solid var(--border-strong)' }}
    >
      <i className="ti ti-alert-triangle text-[15px]" style={{ color: 'var(--text-dim)' }} />
      <span className="text-[12px] leading-snug">{children}</span>
    </div>
  )
}

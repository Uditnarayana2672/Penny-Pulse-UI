import { useEffect, useRef } from 'react'

export interface ToastMessage {
  title: string
  /** The second line. Always states what actually happened, from the response's numbers. */
  sub: string
}

interface ToastProps {
  toast: ToastMessage | null
  onDismiss: () => void
}

/** The confirmation strip, screen-local by design.
 *
 *  Owned by `Categories.tsx` rather than a provider: `UI/CLAUDE.md` puts "adding a second
 *  context provider" on the **Ask before** list, and one screen needing toasts is not a case
 *  for app-wide plumbing. It moves to `src/components/` on the third screen that wants it.
 *
 *  `bottom: 96px` clears the bottom nav, which `AppShell` renders on this route.
 *
 *  Success only, exactly as the prototype: there is no error variant and there should not be
 *  one. Every failure on this page has a specific inline home next to the control that caused
 *  it, and a toast is the wrong place for something the user has to act on — it disappears.
 */
export function Toast({ toast, onDismiss }: ToastProps) {
  // The callback is held in a ref so the timer below can depend on `toast` alone. Depending
  // on `onDismiss` instead restarts the countdown on every parent render — and the parent
  // re-renders as soon as the invalidated categories query comes back, which is always,
  // because that is the write the toast is announcing. The strip then never disappeared.
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss

  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(() => dismiss.current(), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  if (toast === null) return null

  return (
    <div
      // `status`, not `alert`: this reports something that already succeeded, so it should
      // wait for a pause rather than interrupt whatever is being read.
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-24 left-4 z-60 flex items-center gap-2.5 rounded-[14px] px-3.5 py-3"
      style={{
        background: 'var(--color-brand)',
        color: 'var(--color-on-brand)',
        boxShadow: '0 14px 34px rgb(0 0 0 / 0.55)',
      }}
    >
      <i aria-hidden="true" className="ti ti-check text-[17px]" />
      <div className="flex-1">
        <div className="text-[13px] font-semibold">{toast.title}</div>
        <div className="mt-px text-[11.5px]" style={{ opacity: 0.66 }}>
          {toast.sub}
        </div>
      </div>
    </div>
  )
}

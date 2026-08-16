import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

interface BottomSheetProps {
  title: string
  /** Second line in the header. The merge sheet states what the merge will move. */
  subtitle?: string
  onClose: () => void
  children: ReactNode
}

/** The sheet every category action opens in.
 *
 *  Geometry is the prototype's, down to the asymmetric radius: `22px 22px 40px 40px`, whose
 *  bottom corners match the device frame's own 40px so the panel looks seated in the phone
 *  rather than floating above it. The panel background is the *page* colour, separated from
 *  the page only by a hairline — that is deliberate in the prototype and the reason the
 *  backdrop has to be as dark as it is.
 *
 *  Built here rather than in `src/components/` because this codebase extracts on the third
 *  occurrence and Categories is the first screen to need a sheet at all.
 *
 *  Two things the prototype does not do, added because a phone prototype can skip them and a
 *  real PWA cannot: Escape closes, and Tab is trapped inside the panel. Without the trap,
 *  tabbing out of an open sheet lands on the category rows behind it, which are still
 *  clickable and would open a second sheet over the first.
 */
export function BottomSheet({ title, subtitle, onClose, children }: BottomSheetProps) {
  const panel = useRef<HTMLDivElement>(null)

  // Held in a ref so the effect below depends on nothing and therefore runs once. `onClose`
  // is an inline arrow in every caller, so depending on it re-ran the effect on each parent
  // render — which re-focused the first element and yanked the caret out of the name field
  // mid-word whenever a background refetch landed.
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const node = panel.current
    if (node === null) return

    // Focus moves into the sheet on open, so the next Tab stays inside it and a screen
    // reader starts reading the dialog rather than continuing down the page behind.
    const focusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      )

    const first = focusable()[0]
    if (first === undefined) node.focus()
    else first.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = focusable()
      if (items.length === 0) return

      const edge = event.shiftKey ? items[0] : items[items.length - 1]
      if (document.activeElement !== edge) return

      // At the last element going forwards, or the first going backwards: wrap rather than
      // letting focus escape to the list behind the backdrop.
      event.preventDefault()
      const target = event.shiftKey ? items[items.length - 1] : items[0]
      target.focus()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end"
      style={{ background: 'rgb(4 4 6 / 0.66)' }}
    >
      {/* The dismiss target is the gap above the panel, never the panel itself — a tap
          inside a form must not close the form. A button rather than a div so it is
          reachable without a pointer. */}
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1" />

      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="overflow-y-auto pt-2 pb-[26px] outline-none"
        style={{
          background: 'var(--surface)',
          borderTop: '0.5px solid rgb(255 255 255 / 0.14)',
          borderRadius: '22px 22px 40px 40px',
          maxHeight: '86%',
        }}
      >
        {/* Decorative in the prototype too — there is no drag gesture behind it. It is what
            tells a user the panel is a sheet and not a new screen. */}
        <div className="flex justify-center pt-2 pb-3">
          <div
            aria-hidden="true"
            style={{
              width: 34,
              height: 3,
              borderRadius: 99,
              background: 'rgb(255 255 255 / 0.16)',
            }}
          />
        </div>

        <div
          className="px-5 pb-3"
          style={{ borderBottom: '0.5px solid rgb(255 255 255 / 0.07)' }}
        >
          <div className="text-[15px] font-medium" style={{ color: 'var(--text)' }}>
            {title}
          </div>
          {subtitle !== undefined && (
            <div className="mt-[3px] text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3.5 px-5 pt-3.5">{children}</div>
      </div>
    </div>
  )
}

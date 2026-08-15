import { iconClass } from '@/lib/icons'
import { formatMinor } from '@/lib/money'
import type { CategoryTemplateOut, PreviewBudgetOut } from '@/types/api'

/** One tap moves a limit by a hundred rupees. Small enough to fine-tune a food budget,
 *  large enough that reaching a rent figure is not forty taps. */
const STEP_MINOR = 10_000

interface BudgetPreviewStepProps {
  preview: PreviewBudgetOut | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  templatesByKey: Map<string, CategoryTemplateOut>
  /** Only the rows the user has actually changed, keyed by template. */
  edits: Map<string, number>
  onEdit: (templateKey: string, limitMinor: number) => void
  onResetEdits: () => void
}

/** Step 4. A budget that is already filled in, and adjustable.
 *
 *  Never an empty budget and never a twelve-field form: the server computes a complete
 *  allocation from income and the chosen categories, and this screen shows real numbers
 *  before anything is written. The unallocated line is the point rather than a rounding
 *  remainder — FUTURE has no seeded categories, so an empty savings line is visible on day
 *  one instead of hidden.
 *
 *  The user accepts or adjusts (decision bullet 4, FR-130). Adjusting edits a category's
 *  limit directly rather than moving a bucket percentage: `POST /onboarding/preview-budget`
 *  takes income and a category set and nothing else, so a percentage slider would have no
 *  endpoint to recompute against and the client would have to do the allocation itself.
 *  Editing a limit needs no recomputation at all — `POST /onboarding/complete` accepts the
 *  limits verbatim, which is exactly what FR-130 intends.
 */
export function BudgetPreviewStep({
  preview,
  isPending,
  isError,
  onRetry,
  templatesByKey,
  edits,
  onEdit,
  onResetEdits,
}: BudgetPreviewStepProps) {
  return (
    <div>
      <h1 className="mt-1.5 text-xl font-medium tracking-tight">A budget, already filled in.</h1>
      <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Split across Needs, Wants and Future, then shared inside each bucket. Change anything —
        nothing is saved yet.
      </p>

      {isPending && (
        <p className="mt-6 text-[13px]" style={{ color: 'var(--text-muted)' }}>
          Working out your budget…
        </p>
      )}

      {isError && (
        <div className="mt-6">
          <p role="alert" className="text-[13px] text-spend">
            Could not work out a budget just now.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 text-[13px] font-medium text-brand underline"
          >
            Try again
          </button>
        </div>
      )}

      {preview !== undefined && (
        <BudgetCard
          preview={preview}
          templatesByKey={templatesByKey}
          edits={edits}
          onEdit={onEdit}
          onResetEdits={onResetEdits}
        />
      )}
    </div>
  )
}

interface BudgetCardProps {
  preview: PreviewBudgetOut
  templatesByKey: Map<string, CategoryTemplateOut>
  edits: Map<string, number>
  onEdit: (templateKey: string, limitMinor: number) => void
  onResetEdits: () => void
}

function BudgetCard({ preview, templatesByKey, edits, onEdit, onResetEdits }: BudgetCardProps) {
  const limitFor = (templateKey: string, suggested: number): number => {
    const edited = edits.get(templateKey)
    return edited === undefined ? suggested : edited
  }

  // A running total of what will be SENT, not a figure the server produced. The server
  // recomputes and returns the authoritative period and limits from
  // `POST /onboarding/complete`; this is the same arithmetic a form does when it shows a
  // subtotal under fields the user is still typing into.
  const allocated = preview.suggested_limits.reduce(
    (total, limit) => total + limitFor(limit.template_key, limit.limit_minor),
    0,
  )
  // The server's own identity: unallocated = income - allocated. Recovering income this way
  // rather than re-summing bucket targets keeps one source for it.
  const income = preview.allocated_total_minor + preview.unallocated_minor
  const unallocated = income - allocated
  const edited = edits.size > 0

  return (
    <>
      <div
        className="mt-4 overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
      >
        {preview.suggested_limits.map((limit, index) => {
          const template = templatesByKey.get(limit.template_key)
          const value = limitFor(limit.template_key, limit.limit_minor)
          const changed = edits.has(limit.template_key)

          return (
            <div
              key={limit.template_key}
              className="flex items-center gap-2.5 px-3.5 py-2.5"
              style={{ borderTop: index === 0 ? undefined : '0.5px solid var(--divider)' }}
            >
              <i
                className={`${iconClass(template?.icon ?? 'dots')} text-base`}
                style={{ color: template?.colour ?? 'var(--text-dim)' }}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px]">{template?.name ?? limit.template_key}</div>
                <div className="mt-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {limit.default_bucket}
                  {changed && ' · edited'}
                </div>
              </div>

              <Stepper
                label={template?.name ?? limit.template_key}
                value={value}
                onChange={(next) => onEdit(limit.template_key, next)}
              />
            </div>
          )
        })}

        <div className="flex px-3.5 py-3" style={{ borderTop: '0.5px solid var(--border)' }}>
          <span className="flex-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Allocated
          </span>
          <span className="numeric text-[13px]">{formatMinor(allocated)}</span>
        </div>
        <div className="flex px-3.5 py-3" style={{ borderTop: '0.5px solid var(--divider)' }}>
          <span className="flex-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {unallocated < 0 ? 'Over-allocated' : 'Unallocated'}
          </span>
          {/* Never clamped at zero. Over-allocating is a real state the user has to see. */}
          <span
            className="numeric text-[13px]"
            style={unallocated < 0 ? { color: 'var(--color-spend)' } : undefined}
          >
            {formatMinor(Math.abs(unallocated))}
          </span>
        </div>
      </div>

      {unallocated < 0 && (
        <p className="mt-2.5 text-[11.5px] leading-relaxed text-spend">
          Your limits add up to more than your income. You can still save this — it just means
          spending every rupee you plan to.
        </p>
      )}

      {unallocated >= 0 && preview.unallocated_note !== null && !edited && (
        <p className="mt-2.5 text-[11.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {preview.unallocated_note}
        </p>
      )}

      {edited && (
        <button
          type="button"
          onClick={onResetEdits}
          className="mt-3 text-[11.5px]"
          style={{ color: 'var(--text-dim)', borderBottom: '0.5px solid var(--border-strong)' }}
        >
          Reset to suggested
        </button>
      )}
    </>
  )
}

interface StepperProps {
  label: string
  value: number
  onChange: (next: number) => void
}

/** Minus, amount, plus — the pattern the prototype uses on its budget sheets.
 *
 *  A limit never goes below zero: the database has `CHECK (limit_minor >= 0)`, and "remove
 *  this category" is deselecting it on the previous step, not stepping it to nothing.
 */
function Stepper({ label, value, onChange }: StepperProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - STEP_MINOR))}
        disabled={value === 0}
        aria-label={`Lower the ${label} limit`}
        className="flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-30"
        style={{ border: '0.5px solid var(--border-strong)', color: 'var(--text-dim)' }}
      >
        <i className="ti ti-minus text-[13px]" />
      </button>
      <span className="numeric min-w-[68px] text-right text-[13px]">{formatMinor(value)}</span>
      <button
        type="button"
        onClick={() => onChange(value + STEP_MINOR)}
        aria-label={`Raise the ${label} limit`}
        className="flex h-7 w-7 items-center justify-center rounded-lg"
        style={{ border: '0.5px solid var(--border-strong)', color: 'var(--text-dim)' }}
      >
        <i className="ti ti-plus text-[13px]" />
      </button>
    </div>
  )
}

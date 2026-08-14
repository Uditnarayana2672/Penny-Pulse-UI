import { iconClass } from '@/lib/icons'
import { formatMinor } from '@/lib/money'
import type { CategoryTemplateOut, PreviewBudgetOut } from '@/types/api'

interface BudgetPreviewStepProps {
  preview: PreviewBudgetOut | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  templatesByKey: Map<string, CategoryTemplateOut>
}

/** Step 4. A budget that is already filled in.
 *
 *  Never an empty budget and never a twelve-field form: the server computes a complete
 *  allocation from income and the chosen categories, and this screen shows real numbers
 *  before anything is written. The unallocated line is the point rather than a rounding
 *  remainder — FUTURE has no seeded categories, so an empty savings line is visible on day
 *  one instead of hidden. */
export function BudgetPreviewStep({
  preview,
  isPending,
  isError,
  onRetry,
  templatesByKey,
}: BudgetPreviewStepProps) {
  return (
    <div>
      <h1 className="mt-1.5 text-xl font-medium tracking-tight">A budget, already filled in.</h1>
      <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Split across Needs, Wants and Future, then shared inside each bucket. Nothing is saved
        yet.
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
        <>
          <div
            className="mt-4 overflow-hidden rounded-2xl border"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
          >
            {preview.suggested_limits.map((limit, index) => {
              const template = templatesByKey.get(limit.template_key)
              return (
                <div
                  key={limit.template_key}
                  className="flex items-center gap-2.5 px-3.5 py-3"
                  style={{
                    borderTop: index === 0 ? undefined : '0.5px solid var(--divider)',
                  }}
                >
                  <i
                    className={`${iconClass(template?.icon ?? 'dots')} text-base`}
                    style={{ color: template?.colour ?? 'var(--text-dim)' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px]">
                      {template?.name ?? limit.template_key}
                    </div>
                    <div
                      className="mt-0.5 text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {limit.default_bucket}
                    </div>
                  </div>
                  <span className="numeric text-[13px]">{formatMinor(limit.limit_minor)}</span>
                </div>
              )
            })}

            <div
              className="flex px-3.5 py-3"
              style={{ borderTop: '0.5px solid var(--border)' }}
            >
              <span className="flex-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Allocated
              </span>
              <span className="numeric text-[13px]">
                {formatMinor(preview.allocated_total_minor)}
              </span>
            </div>
            <div
              className="flex px-3.5 py-3"
              style={{ borderTop: '0.5px solid var(--divider)' }}
            >
              <span className="flex-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Unallocated
              </span>
              <span className="numeric text-[13px]">
                {formatMinor(preview.unallocated_minor)}
              </span>
            </div>
          </div>

          {preview.unallocated_note !== null && (
            <p
              className="mt-2.5 text-[11.5px] leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              {preview.unallocated_note}
            </p>
          )}
        </>
      )}
    </div>
  )
}

import { iconClass } from '@/lib/icons'
import type { CategoryTemplateOut } from '@/types/api'

interface IncomeCategoriesStepProps {
  income: string
  onIncome: (value: string) => void
  monthStartDay: string
  onMonthStartDay: (value: string) => void
  templates: CategoryTemplateOut[]
  selectedKeys: string[]
  onToggle: (templateKey: string) => void
}

/** Step 2. Income, the salary date, and which categories to start with.
 *
 *  Income is required and has no skip path: allocation, savings rate and every feasibility
 *  verdict later are uncomputable without it. All twelve categories start selected, because
 *  accepting a sensible default in one tap beats filling in a twelve-field form. */
export function IncomeCategoriesStep({
  income,
  onIncome,
  monthStartDay,
  onMonthStartDay,
  templates,
  selectedKeys,
  onToggle,
}: IncomeCategoriesStepProps) {
  const selected = new Set(selectedKeys)

  return (
    <div>
      <h1 className="mt-1.5 text-xl font-medium tracking-tight">What comes in, and when?</h1>
      <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Your salary date becomes the start of every budget month — the 1st is a bank&rsquo;s
        idea of a month, not yours.
      </p>

      <div className="mt-4 flex gap-2">
        <div className="flex flex-[2] flex-col gap-1.5">
          <label htmlFor="income" className="sr-only">
            Monthly income
          </label>
          <input
            id="income"
            name="income"
            value={income}
            onChange={(event) => onIncome(event.target.value)}
            placeholder="Monthly income"
            inputMode="decimal"
            enterKeyHint="next"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="numeric w-full rounded-xl border px-3.5 py-3 text-sm outline-none focus:border-brand"
            style={{ borderColor: 'var(--border-strong)', background: 'var(--surface-soft)' }}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="month-start-day" className="sr-only">
            Salary day of month
          </label>
          <input
            id="month-start-day"
            name="month-start-day"
            value={monthStartDay}
            onChange={(event) => onMonthStartDay(event.target.value)}
            placeholder="Day"
            inputMode="numeric"
            enterKeyHint="done"
            autoComplete="off"
            className="numeric w-full rounded-xl border px-3.5 py-3 text-center text-sm outline-none focus:border-brand"
            style={{ borderColor: 'var(--border-strong)', background: 'var(--surface-soft)' }}
          />
        </div>
      </div>

      <div className="mt-6 mb-2.5 flex items-center justify-between">
        <span
          className="text-[10.5px] tracking-widest uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Categories to start with
        </span>
        <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          {selectedKeys.length} of {templates.length} chosen
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {templates.map((template) => {
          const isSelected = selected.has(template.template_key)
          return (
            <button
              key={template.template_key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(template.template_key)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[12.5px] font-medium"
              // The prototype inverts a chosen tile — near-white fill, near-black text —
              // rather than tinting it. At twelve tiles that is the difference between
              // scanning what is on and reading each one.
              style={
                isSelected
                  ? {
                      background: 'var(--text)',
                      color: 'var(--surface)',
                      border: '0.5px solid var(--text)',
                    }
                  : {
                      background: 'var(--surface-soft)',
                      color: 'var(--text)',
                      border: '0.5px solid var(--border)',
                    }
              }
            >
              <i
                className={`${iconClass(template.icon)} text-base`}
                // Dark on a selected tile, because the seeded colours are mid-tone and
                // several of them vanish against near-white.
                style={{ color: isSelected ? 'var(--surface)' : template.colour }}
              />
              {/* The full name here, not `short_label`. Short labels exist for the
                  entry-screen grid, where four columns leave room for "Grocery" and not
                  "Groceries"; this grid has two columns and the prototype spells them out. */}
              <span className="truncate">{template.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

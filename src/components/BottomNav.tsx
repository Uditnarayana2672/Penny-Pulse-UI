import { NavLink, useNavigate } from 'react-router'

const TABS = [
  { to: '/', label: 'Home', end: true },
  { to: '/records', label: 'Records', end: false },
  { to: '/budget', label: 'Budget', end: false },
  { to: '/analysis', label: 'Analysis', end: false },
] as const

export function BottomNav() {
  const navigate = useNavigate()

  return (
    <nav
      className="safe-bottom sticky bottom-0 border-t"
      style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {TABS.slice(0, 2).map((tab) => (
          <Tab key={tab.to} {...tab} />
        ))}

        <div className="flex justify-center">
          {/* The entry screen is the product; it gets the thumb's resting position. */}
          <button
            type="button"
            aria-label="Add transaction"
            onClick={() => navigate('/add')}
            className="-mt-6 flex size-14 items-center justify-center rounded-2xl bg-brand text-2xl text-on-brand shadow-lg"
          >
            +
          </button>
        </div>

        {TABS.slice(2).map((tab) => (
          <Tab key={tab.to} {...tab} />
        ))}
      </div>
    </nav>
  )
}

function Tab({ to, label, end }: { to: string; label: string; end: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="flex flex-col items-center gap-1 py-3 text-xs"
      style={({ isActive }) => ({ color: isActive ? 'var(--color-brand)' : 'var(--text-muted)' })}
    >
      {label}
    </NavLink>
  )
}

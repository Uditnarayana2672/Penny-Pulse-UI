import { Link } from 'react-router'

import { useAuth } from '@/auth/useAuth'
import { ScreenHeader } from '@/components/ScreenHeader'

/** Month start day, notify time, CSV export, theme, categories, accounts, sign out. */
export function Settings() {
  const { session, signOut } = useAuth()

  return (
    <>
      <ScreenHeader title="Settings" subtitle={session?.user.email ?? undefined} />

      <ul className="flex flex-col gap-2">
        <li>
          <Link
            to="/categories"
            className="block rounded-xl border px-4 py-3"
            style={{ borderColor: 'var(--border)' }}
          >
            Categories
          </Link>
        </li>
        <li>
          <Link
            to="/accounts"
            className="block rounded-xl border px-4 py-3"
            style={{ borderColor: 'var(--border)' }}
          >
            Accounts
          </Link>
        </li>
        <li>
          <button
            type="button"
            onClick={signOut}
            className="w-full rounded-xl border px-4 py-3 text-left text-spend"
            style={{ borderColor: 'var(--border)' }}
          >
            Sign out
          </button>
        </li>
      </ul>
    </>
  )
}

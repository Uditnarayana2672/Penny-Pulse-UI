import { Outlet } from 'react-router'

import { BottomNav } from '@/components/BottomNav'

export function AppShell() {
  return (
    <div className="flex h-full flex-col">
      <main className="mx-auto w-full max-w-md flex-1 overflow-y-auto px-4 pt-4 pb-2">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

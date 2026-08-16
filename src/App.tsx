import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router'

import { AuthProvider } from '@/auth/AuthProvider'
import { RequireAuth } from '@/auth/RequireAuth'
import { RequireOnboarded } from '@/auth/RequireOnboarded'
import { AppShell } from '@/components/AppShell'
import { queryClient } from '@/lib/queryClient'
import { supabaseConfigured } from '@/lib/supabase'
import { Accounts } from '@/screens/Accounts'
import { AddTransaction } from '@/screens/AddTransaction'
import { Analysis } from '@/screens/Analysis'
import { Budget } from '@/screens/Budget'
import { Categories } from '@/screens/Categories'
import { Home } from '@/screens/Home'
import { MissingConfig } from '@/screens/MissingConfig'
import { NotFound } from '@/screens/NotFound'
import { Onboarding } from '@/screens/Onboarding'
import { Records } from '@/screens/Records'
import { Settings } from '@/screens/Settings'
import { SignIn } from '@/screens/SignIn'

export function App() {
  if (!supabaseConfigured) return <MissingConfig />

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/sign-in" element={<SignIn />} />

            <Route element={<RequireAuth />}>
              {/* Outside RequireOnboarded on purpose: gating the flow on having completed
                  the flow bounces a new user between the two forever. */}
              <Route path="/onboarding" element={<Onboarding />} />

              <Route element={<RequireOnboarded />}>
                {/* Add is full-screen: the bottom nav would steal thumb space from the keypad. */}
                <Route path="/add" element={<AddTransaction />} />

                <Route element={<AppShell />}>
                  <Route index element={<Home />} />
                  <Route path="/records" element={<Records />} />
                  <Route path="/budget" element={<Budget />} />
                  <Route path="/analysis" element={<Analysis />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/accounts" element={<Accounts />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

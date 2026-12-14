'use client'

import type { ReactNode } from 'react'
import { Suspense } from 'react'
import AppNavigation from '@/components/AppNavigation'
import AppHeader from '@/components/AppHeader'
import OfflineSupport from '@/components/OfflineSupport'
import { ThemeProvider } from '@/components/ThemeProvider'

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <OfflineSupport />
      <Suspense fallback={null}>
        <AppHeader />
      </Suspense>
      {children}
      <Suspense fallback={null}>
        <AppNavigation />
      </Suspense>
    </ThemeProvider>
  )
}
